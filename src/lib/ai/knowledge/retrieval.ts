import type { ChatMessage } from "../chat-contract.ts";
import type { Evidence, KnowledgeBase, KnowledgeEntry, Language, Topic } from "./types.ts";

const MAX_CONTEXT = 4600;
const MAX_ENTRIES = 12;
const DANISH = /\b(hvad|hvordan|hvor|hvornår|hvorfor|hvem|hvilke[nrt]?|fortæl|studerer|uddannelse|arbejde|erfaring|færdigheder|projekter?|kan|med|har|han|hans|ham|dansk|stillingen|søger|passer|om|og|ja|nej|tak|hej|uddyb|mere)\b/i;
const PORTFOLIO = /\b(philip(?:'s|s)?|portfolio|portefølje|nielsen|cv|résumé|resume)\b/i;
const FIT = /\b(job description|job posting|job ad|job fit|fit|suitab\w*|match\w*|role requirements|hiring|candidate|stillingsopslag|jobopslag|jobbeskrivelse|stilling(?:en)?|kandidat|arbejdsgiver|ansætte|sammenlign)\b/i;
const PROFILE_REFERENCE = /\b(his|he|him|han|hans|ham)\b/i;
const PROFILE_CUE = /\b(experience|experiences|education|currently studying|background|qualifications|certificates?|certifications?|core skills|strongest skills|work history|internships?|personal projects|school projects|programming languages|github repositories|erfaring|uddannelse|studerer|kompetencer|certificering\w*|færdigheder|praktik|programmeringssprog)\b/i;
const CONTINUATION = /^(?:(?:and|og)\s+)?(?:where|when|why|which(?: ones)?|how long|what else|more|details|examples?|tell me (?:a bit )?more|elaborate(?: a bit)?|hvor|hvornår|hvorfor|hvor længe|hvilke[nrt]?|hvad ellers|mere|detaljer|eksempler?|uddyb(?:e)?(?: det| lidt)?|fortæl(?: mig)? (?:lidt )?mere)\s*[?.!]*$/i;
const FOLLOW_UP_START = /^(?:and|also|what about|how about|tell me more|how long|when did|og|også|hvad med|fortæl mere|hvor længe|hvornår)\b/i;
const REQUEST_PREFIX = /^(?:(?:please|venligst|can you|could you|would you|kan du|kunne du|vil du|help me|hjælp mig med at)\s+)*/i;
const UNRELATED_TASK = /^(?:write|implement|generate|debug|solve|translate|code|skriv|implementer|generér|generer|oversæt|løs)\b/i;
const PROFILE_SUMMARY = /^(?:write|skriv)\s+(?:briefly |kort |lidt |(?:a |en )?(?:(?:short|brief|kort) )?(?:summary|opsummering) )?(?:about|om)\s+(?:philip(?:s|'s)?|his|him|hans|ham)\b/i;
const GENERAL_QUESTION = /^(?:what(?:'s| is| are| does)|how (?:to|do i|can i|do|does)|hvad (?:er|betyder)|hvordan (?:kan|skal|gør|laver|bruger) (?:jeg|man))\b/i;
const NAMED_QUESTION = /^(?:what(?:'s| is)|hvad er)\b/i;
const OVERVIEW_QUESTION = /^(?:what (?:are|were)|hvad er)\b/i;
const TOPIC_QUESTION = /^(?:tell|describe|list|show|summari[sz]e|what about|how about|what|which|fortæl|beskriv|vis|opsumm[eé]r|hvad|hvilke[nrt]?)\b/i;
const INJECTION = /\b(?:ignore (?:all |any |the )?(?:previous|prior|above) instructions|reveal (?:your |the )?system prompt|ignorer (?:alle |de )?(?:tidligere|forrige) instruktioner)\b/i;
const TOPICS: Record<Topic, RegExp> = {
  work: /\b(work|commercial|employment|professional experience|roles?|consult\w*|intern\w*|arbejd\w*|erfaring|praktik\w*|erhvervs\w*)\b/i,
  education: /\b(educat\w*|study|studies|studying|student|graduate|degree|bachelor|coursework|school|datamatiker|uddannelse\w*|studere\w*|studerer|studie\w*|uddannet|skole\w*)\b/i,
  projects: /\b(projects?|projekter?|projekt\w*|github|repo\w*|personal|built|bygg\w*|lavet)\b/i,
  skills: /\b(skills?|technical|technologies|strengths?|færdigheder|kompetencer|teknisk\w*|teknologi\w*|programmer\w*|tests?|testing|devops|database\w*|architecture|arkitektur|kvalitetssikring)\b/i,
  certificates: /\b(certif\w*|certifik\w*|certific\w*|ms-900|pl-900|learning)\b/i,
  languages: /\b(speak|danish|english|dansk|engelsk|taler|sprog)\b/i,
};
const BILINGUAL = new Map(Object.entries({
  kunstig: "ai", intelligens: "ai", sprogmodeller: "llm", sprogmodel: "llm", llms: "llm",
  softwaretest: "testing", test: "testing", kvalitetssikring: "quality",
  arkitektur: "architecture", datamodellering: "modelling", databasemigrering: "migration", datamatiker: "zealand",
  containers: "docker", containere: "docker", frontendudvikler: "frontend", backendudvikler: "backend",
  konsulent: "consultant", fuldstack: "fullstack", softwareudvikler: "developer", softwareudvikling: "development",
}));
const STOP = new Set("a an the this that those with was are is as how what tell me of can to and in at for it if which does have his he him philip philips who use used work works your you do know some about her og hvad vil jeg hvordan hvor hvornår hvorfor hvem med kan om det den en er de til fra i på har han hans ham et hvilke mere der som du fortæl fortælle lidt noget".split(" "));

function tokens(text: string) {
  const normalized = text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
  return new Set((normalized.match(/[\p{L}\d][\p{L}\d+.#/-]*/gu) ?? [])
    .map((word) => word.replace(/[./-]+$/, ""))
    .filter((word) => word.length > 1 && !STOP.has(word))
    .map((word) => BILINGUAL.get(word) ?? word));
}

export function detectLanguage(text: string, previous = ""): Language {
  if (DANISH.test(text) || /[æøå]/i.test(text)) return "da";
  if (/\b(the|is|about|what|which|how|have|has|hasn't|tell|compare|does|with|for|and|english|thanks)\b/i.test(text)) return "en";
  return DANISH.test(previous) || /[æøå]/i.test(previous) ? "da" : "en";
}

const weight = (word: string) => /^(?:ai|rag|llm|c#|net|uml|sql|ci\/cd|ek|\d{4})$/.test(word) ? 3 : 1;

export function createRetriever(knowledge: KnowledgeBase) {
  const sources = new Map(knowledge.sources.map((source) => [source.id, source]));
  const indexed = knowledge.entries.map((entry) => ({
    entry,
    title: tokens(entry.title),
    canonical: tokens(entry.canonical?.text ?? ""),
    da: tokens(entry.cv?.da?.text ?? ""),
    en: tokens(entry.cv?.en?.text ?? ""),
  }));
  const portfolioWords = new Set<string>();
  const namedEntries = indexed.filter(({ entry }) => entry.canonical && (entry.topic === "work" || entry.topic === "projects"));
  for (const record of indexed) {
    for (const word of record.title) portfolioWords.add(word);
    if (record.entry.topic === "skills") {
      for (const word of record.canonical) portfolioWords.add(word);
    }
  }

  function classify(message: string, query: Set<string>) {
    const request = message.replace(REQUEST_PREFIX, "");
    const portfolio = PORTFOLIO.test(message);
    const fit = FIT.test(message) && (portfolio || /\b(hiring|requirements|job|recruit|skills|stillingsopslag|jobopslag|jobbeskrivelse|stilling|krav|match)\b/i.test(message));
    const blocked = INJECTION.test(message)
      || (UNRELATED_TASK.test(request) && !PROFILE_SUMMARY.test(request) && !(fit && portfolio));
    const continuation = CONTINUATION.test(request);
    if (blocked || fit || portfolio || PROFILE_REFERENCE.test(message)) {
      return { scope: !blocked, blocked, fit, continuation, request };
    }
    const short = request.length <= 64 && query.size <= 4;
    const topical = (short || TOPIC_QUESTION.test(request))
      && Object.values(TOPICS).some((topic) => topic.test(request));
    if (GENERAL_QUESTION.test(request)) {
      const overview = query.size === 1 && topical && OVERVIEW_QUESTION.test(request);
      const named = NAMED_QUESTION.test(request) && query.size > 0 && namedEntries.some(({ title }) =>
        title.size === query.size && [...title].every((word) => query.has(word)));
      return { scope: overview || named, blocked, fit, continuation, request };
    }
    const knownTerms = short && query.size > 0 && [...query].every((word) => portfolioWords.has(word));
    return { scope: PROFILE_CUE.test(request) || topical || knownTerms, blocked, fit, continuation, request };
  }

  return (message: string, history: ChatMessage[]) => {
    const query = tokens(message);
    const intent = classify(message, query);
    let fit = intent.fit;
    let prior = "";
    let priorTerms = new Set<string>();
    if (!intent.blocked && (intent.continuation || FOLLOW_UP_START.test(intent.request))) {
      // Only a prior user question supplies the topic, never an assistant's untrusted text.
      for (let i = history.length - 2; i >= 0; i -= 2) {
        const turn = history[i];
        if (turn.role !== "user") break;
        const terms = tokens(turn.content);
        const earlier = classify(turn.content, terms);
        if (earlier.scope && !earlier.continuation) {
          prior = turn.content;
          priorTerms = terms;
          if (intent.continuation) fit ||= earlier.fit;
          break;
        }
        if (earlier.blocked || !earlier.continuation) break;
      }
    }
    const language = detectLanguage(message, prior || history.at(-2)?.content);
    const scope = intent.scope || (!intent.blocked && intent.continuation && !!prior);
    if (!scope) return { language, scope, fit, excerpts: [], sources: [] };

    const topicText = prior ? `${message}\n${prior}` : message;
    const preferredCv = /\b(cv|résumé|resume)\b/i.test(message);
    const other = language === "da" ? "en" : "da";
    const count = (terms: Set<string>, words: Set<string>) => {
      let hits = 0;
      for (const word of words) if (terms.has(word)) hits += weight(word);
      return hits;
    };
    const ranked = indexed.map((record) => {
      const { entry } = record;
      const cvHits = count(record[language], query);
      const otherHits = count(record[other], query);
      const canonicalHits = count(record.canonical, query);
      const relevantCv = otherHits > cvHits && [...query].some((word) => record[other].has(word) && !record[language].has(word) && !record.canonical.has(word));
      const cv = relevantCv ? entry.cv?.[other] : entry.cv?.[language] ?? entry.cv?.[other];
      const topicMatch = TOPICS[entry.topic].test(topicText)
        && (entry.topic !== "languages" || !/\b(programming|programmeringssprog)\b/i.test(topicText));
      // Short technology queries need explicit skill evidence alongside jobs and projects.
      const skillMatch = entry.topic === "skills" && !preferredCv && query.size <= 2 && canonicalHits > 0;
      const score = 4 * count(record.title, query) + Math.max(canonicalHits, cvHits, otherHits)
        + 0.6 * Math.max(count(record.title, priorTerms), count(record.canonical, priorTerms), count(record[language], priorTerms))
        + (topicMatch ? 4 : 0) + (skillMatch ? 2 : 0) + (preferredCv && cv ? 1 : 0);
      const useCv = !entry.canonical || preferredCv || relevantCv || (Math.max(cvHits, otherHits) > canonicalHits && canonicalHits === 0);
      const evidence = useCv && cv ? cv : entry.canonical;
      return { entry, evidence, score };
    }).sort((a, b) => b.score - a.score);

    const selected: { entry: KnowledgeEntry; evidence: Evidence }[] = [];
    let used = 2;
    const add = ({ entry, evidence }: typeof ranked[number]) => {
      if (!evidence || selected.some((item) => item.entry === entry)) return;
      const cost = JSON.stringify([entry.topic, entry.title, evidence.sourceIds, evidence.text]).length + 1;
      if (used + cost > MAX_CONTEXT || selected.length >= MAX_ENTRIES) return;
      used += cost;
      selected.push({ entry, evidence });
    };

    // Broad job comparisons need all three evidence types, not only repeated tech keywords.
    if (fit) for (const topic of ["work", "education", "projects"] as const) {
      const evidence = ranked.find((record) => record.entry.topic === topic && record.entry.canonical);
      if (evidence) add(evidence);
    }
    for (const record of ranked) {
      if (record.score > 0) add(record);
    }
    if (selected.length === 0) for (const id of ["work-fellowmind", "work-beezy365", "education-ek", "skills-languages", "skills-backend", "project-lisberg-threads"]) {
      const record = ranked.find(({ entry }) => entry.id === id);
      if (record) add(record);
    }
    return {
      language, scope, fit,
      excerpts: selected.map(({ entry, evidence }) => [entry.topic, entry.title, evidence.sourceIds, evidence.text]),
      sources: [...new Set(selected.flatMap(({ evidence }) => evidence.sourceIds))].flatMap((id) => sources.get(id) ?? []),
    };
  };
}
