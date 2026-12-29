// What the company owes and by when, from the people it employs in each country: pay transparency and AI at work. The law
// is not written here. Two tools hold it and hand it over through their calendar.js: the pay transparency kit and the AI
// Act kit. This file puts their answers in one order of dates and writes the calendar file. Pure: no page, no text.
//
//   staffOf(list)                -> { IT: 120 }   people in the company by country; the answer given when there is no column
//   inquire(staff, load, lang)   -> { pay, ai }, each what the tool says, or null when it does not answer
//   agenda({ pay, ai })          -> { ahead, always, none }
//     ahead   by date: { date, kind: "report" | "remedy" | "ai", countries: [the pay kit's entries], items: [AI duties] }
//             a report that comes back is there once, on its next date
//     always  { yearly: [countries], answer: months, now: [AI duties in force], rules: [{ country, rules }] }
//     none    countries of the Union where no report is owed
//   events({ pay, ai })          -> one per country and date, the reports of the coming years included
//   writeIcs(events, stamp)      -> the file; events: { id, date, title, note, days: [reminders, days before] }
import { country } from "../design/values.js";
import { people } from "./company.js";

export function staffOf(list) {
  const who = people(list), out = {};
  if (!who.countries.length) return who.people ? { [list.answers.country]: who.people } : {};
  for (const c of who.countries) { const k = country(c.name); out[k] = (out[k] || 0) + c.people; }
  return out;
}

export async function inquire(staff, load, lang) {
  const one = async (tool) => { try { return await (await load(tool)).duties(staff, { lang }); } catch { return null; } };
  const [pay, ai] = await Promise.all([one("pay"), one("ai")]);
  return { pay, ai };
}

const by = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
export function agenda({ pay, ai }) {
  const ahead = new Map(), put = (date, kind, x) => { const k = `${date} ${kind}`, e = ahead.get(k) || ahead.set(k, { date, kind, countries: [], items: [] }).get(k); e.countries.push(...(x.countries || [])); e.items.push(...(x.items || [])); };
  for (const c of pay ?? []) if (c.reports.length) { put(c.reports[0], "report", { countries: [c] }); put(c.remedy, "remedy", { countries: [c] }); }
  if (ai && pay?.length !== 0) put(ai.ahead.from, "ai", { items: ai.ahead.items });
  const yearly = (pay ?? []).filter((c) => c.yearly);
  return { ahead: [...ahead.values()].sort(by), none: (pay ?? []).filter((c) => !c.every),
    always: { yearly, answer: yearly[0]?.answer ?? 0, now: ai && pay?.length !== 0 ? ai.now : [], rules: ai ? ai.countries : [] } };
}

export function events({ pay, ai }) {
  const out = [];
  for (const c of pay ?? []) {
    for (const date of c.reports) out.push({ id: `pay-report-${c.country}-${date}`, date, kind: "report", country: c, days: [90, 14] });
    if (c.reports.length) out.push({ id: `pay-remedy-${c.country}-${c.remedy}`, date: c.remedy, kind: "remedy", country: c, days: [60, 14] });
  }
  if (ai && pay?.length !== 0) out.push({ id: `ai-high-risk-${ai.ahead.from}`, date: ai.ahead.from, kind: "ai", items: ai.ahead.items, days: [180, 30] });
  return out.sort(by);
}

// RFC 5545: whole-day events that do not mark the person as busy. The id stays the same, so a file loaded again after a
// change of the law replaces the events instead of doubling them, in the calendars that honour it.
export function writeIcs(list, stamp) {
  const safe = (s) => String(s).replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const fold = (l) => { const out = []; let cur = "", size = 0; for (const ch of l) { const n = new TextEncoder().encode(ch).length; if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ""; size = 0; } cur += ch; size += n; } out.push(cur); return out.join("\r\n "); };
  const day = (iso, more = 0) => new Date(Date.parse(`${iso}T00:00:00Z`) + more * 86400000).toISOString().slice(0, 10).replaceAll("-", "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//One staff list//Duties//EN", "CALSCALE:GREGORIAN", ...list.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.id}@d0m3n1c0x.github.io`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(e.date)}`, `DTEND;VALUE=DATE:${day(e.date, 1)}`,
    `SUMMARY:${safe(e.title)}`, `DESCRIPTION:${safe(e.note)}`, "TRANSP:TRANSPARENT", ...e.days.flatMap((d) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${safe(e.title)}`, `TRIGGER:-P${d}D`, "END:VALARM"]), "END:VEVENT"]), "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
