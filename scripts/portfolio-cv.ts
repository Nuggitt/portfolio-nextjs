import { readFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { Language, Topic } from "../src/lib/ai/knowledge/types.ts";

const headings = {
  en: { work: "Experience", education: "Education", projects: "Projects", skills: "Skills", certificates: "Certifications", languages: "Languages", stop: /^(Soft Skills|Additional Information|Interests)$/i },
  da: { work: "Erfaring", education: "Uddannelse", projects: "Projekter", skills: "Færdigheder", certificates: "Certificeringer", languages: "Sprog", stop: /^(Personlige kompetencer|Anden information|Interesser)$/i },
} as const;

const months: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", maj: "05", jun: "06", jul: "07",
  aug: "08", sep: "09", sept: "09", oct: "10", okt: "10", nov: "11", dec: "12",
};
const monthPattern = "(?:" + Object.keys(months).join("|") + ")\\.?";
const dateRange = new RegExp(`\\b(${monthPattern})(?:\\s+(\\d{4}))?\\s*[–—-]\\s*(?:(${monthPattern})\\s+(\\d{4})|(present|nu))\\b`, "i");

export function cvPeriod(text: string) {
  const match = dateRange.exec(text);
  if (!match) return undefined;
  const [, from, fromYear, to, toYear, ongoing] = match;
  const month = (value: string) => months[value.toLowerCase().replace(".", "")];
  return `${fromYear ?? toYear}-${month(from)}/${ongoing ? "ongoing" : `${toYear}-${month(to)}`}`;
}

export function professionalText(text: string) {
  return text.normalize("NFKC")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\bhttps?:\/\/\S+|\bwww\.\S+|[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi, "")
    .replace(/(?<![\p{L}\d])(?:\+\d{1,3}[ .-]?)?(?:\d{2}[ .-]?){3}\d{2}(?![\p{L}\d])/gu, "")
    .replace(/\s+/g, " ").trim();
}

function isPrivate(line: string) {
  return /(?:\b(?:address|adresse|email|e-mail|phone|telefon|mobile|mobil|CPR|birth(?:day| date)|fødselsdato|passport|straffeattest|criminal record|driving licence|kørekort|wife|children at home|kone og børn)\b\s*:|\b(?:straffeattest|criminal record|driving licence|kørekort|spending time with my wife)\b|\b(?:api[ _-]?key|password|secret|bearer)\s*[:=])/i.test(line)
    || /\b\d{1,4}\s+(?:[\p{L}.-]+\s+){0,4}(?:street|road|avenue|lane|drive)\b|\b[\p{L}]+(?:gade|vej|vænget|parken)\s+\d{1,4}\b/iu.test(line);
}

type Item = { text: string; x: number; y: number; width: number };
type Row = { x: number; text: string };
export type CvEntry = { topic: Topic; title: string; text: string; period?: string };

function rows(items: Item[]): Row[] {
  items.sort((a, b) => b.y - a.y || a.x - b.x);
  const result: Row[] = [];
  for (let i = 0; i < items.length;) {
    const y = items[i].y;
    const row: Item[] = [];
    while (i < items.length && Math.abs(y - items[i].y) < 1.8) row.push(items[i++]);
    row.sort((a, b) => a.x - b.x);
    let xEnd = row[0].x;
    let text = "";
    for (const item of row) {
      text += (item.x - xEnd >= 12 ? " | " : " ") + item.text;
      xEnd = item.x + item.width;
    }
    result.push({ x: row[0].x, text: text.trim() });
  }
  return result;
}

function professionalRows(rows: Row[]) {
  return rows.flatMap(({ x, text }) => {
    if (isPrivate(text)) return [];
    const clean = professionalText(text);
    return clean && /[\p{L}\d]/u.test(clean) ? [{ x, text: clean }] : [];
  });
}

export async function extractCv(path: string, language: Language): Promise<CvEntry[]> {
  const h = headings[language];
  let task;
  try {
    task = getDocument({ data: new Uint8Array(await readFile(path)), stopAtErrors: true });
    const pdf = await task.promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const { items } = await page.getTextContent();
      pages.push(items.flatMap((item) => "str" in item && item.str.trim()
        ? [{ text: item.str.trim(), x: item.transform[4], y: item.transform[5], width: item.width }] : []));
    }
    const column = pages.flat().find(({ text }) => text === h.work)?.x;
    if (column === undefined) throw new Error(`Missing ${h.work} heading`);
    const sections = new Map<Topic, Row[]>();
    const add = (topic: Topic, row: Row) => {
      const section = sections.get(topic);
      if (section) section.push(row);
      else sections.set(topic, [row]);
    };
    let sidebar: Topic | undefined;
    let main: Topic | undefined;
    for (const items of pages) {
      for (const row of professionalRows(rows(items.filter((item) => item.x < column - 2)))) {
        if (row.text === h.skills) sidebar = "skills";
        else if (row.text === h.languages) sidebar = "languages";
        else if (row.text === h.certificates) sidebar = "certificates";
        else if (h.stop.test(row.text)) sidebar = undefined;
        else if (sidebar) add(sidebar, row);
      }
      for (const row of professionalRows(rows(items.filter((item) => item.x >= column - 2)))) {
        if (row.text === h.work) main = "work";
        else if (row.text === h.education) main = "education";
        else if (row.text === h.projects) main = "projects";
        else if (main) add(main, row);
      }
    }
    const entries: CvEntry[] = [];
    for (const topic of ["work", "education", "projects"] as const) {
      const lines = sections.get(topic) ?? [];
      let start = -1;
      const entryCount = entries.length;
      const addEntry = (end: number) => {
        if (start < 0) return;
        const block = lines.slice(start, end);
        const text = block.map((row) => row.text).join(" ").replace(/(\p{L})- (?=\p{Ll})/gu, "$1-");
        entries.push({ topic, title: block[0].text.split(" | ")[0], text, period: cvPeriod(text) });
      };
      for (let i = 0; i < lines.length; i++) {
        if (Math.abs(lines[i].x - column) > 3) continue;
        const dateLine = topic === "projects" ? lines[i] : lines[i + 1];
        if (dateLine && cvPeriod(dateLine.text)) {
          addEntry(i);
          start = i;
        }
      }
      addEntry(lines.length);
      if (entries.length === entryCount) throw new Error(`No dated ${h[topic]} entries`);
    }
    for (const topic of ["skills", "languages", "certificates"] as const) {
      const lines = sections.get(topic);
      if (!lines?.length) throw new Error(`Missing ${h[topic]} section`);
      entries.push({ topic, title: h[topic], text: lines.map((row) => row.text).join(" ") });
    }
    return entries;
  } catch (error) {
    throw new Error(`CV extraction failed for ${path}`, { cause: error });
  } finally {
    await task?.destroy();
  }
}
