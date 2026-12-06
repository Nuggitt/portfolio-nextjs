const DANISH_AGE = /^(?:(?:hvad med |hvad er )?(?:(?:philips|hans) )?alder|hvor gammel(?: er (?:philip(?: mark nielsen)?|han|du))?)[?!.]*$/i;
const ENGLISH_AGE = /^(?:(?:what about |what(?: is|'s|’s) )?(?:(?:philip['’]s|his) )?age|how old(?: is (?:philip(?: mark nielsen)?|he)| are you)?)[?!.]*$/i;
const DANISH_DATE = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit",
});

function ageOnDate(date: string | undefined, now: Date): number | undefined {
  const value = date?.trim();
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const birth = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(birth.getTime()) || birth.toISOString().slice(0, 10) !== value) return;

  const birthYear = birth.getUTCFullYear();
  if (birthYear < 1900) return;
  const today = DANISH_DATE.formatToParts(now);
  const year = Number(today.find(({ type }) => type === "year")?.value);
  const month = Number(today.find(({ type }) => type === "month")?.value);
  const day = Number(today.find(({ type }) => type === "day")?.value);
  const beforeBirthday = month * 100 + day < (birth.getUTCMonth() + 1) * 100 + birth.getUTCDate();
  const age = year - birthYear - Number(beforeBirthday);
  return age >= 0 ? age : undefined;
}

export function answerAgeQuestion(question: string, birthDate: string | undefined, now = new Date()): string | undefined {
  const text = question.trim().replace(/\s+/gu, " ");
  const danish = DANISH_AGE.test(text);
  if (!danish && !ENGLISH_AGE.test(text)) return;
  const age = ageOnDate(birthDate, now);
  if (age === undefined) {
    return danish ? "Philips alder er ikke oplyst her." : "Philip’s age isn’t disclosed here.";
  }
  return danish ? `Philip er ${age} år.` : `Philip is ${age} years old.`;
}
