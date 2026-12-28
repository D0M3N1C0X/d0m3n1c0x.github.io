// node design/tests/values.test.mjs — how every tool reads a figure, a date, a code for women and men, a country.
// Each line is a way a real export writes it. A wrong reading here is a wrong budget or a wrong pay gap in eight tools.
import assert from "node:assert/strict";
import { country, dates, genders, median, number, numbers, plain } from "../values.js";

let n = 0;
const same = (a, b, what) => { assert.deepEqual(a, b, what); n++; };

// ---- figures: [cell, comma file, value]. null is an empty cell, undefined is not a figure.
for (const [cell, comma, value] of [
  ["1539.70", false, 1539.7], ["1539,70", true, 1539.7], ["1539.70", true, 1539.7], ["1539,70", false, 1539.7], ["0.8", true, 0.8], ["0,8", false, 0.8],
  ["45.000,50", true, 45000.5], ["45,000.50", false, 45000.5], ["45.000,50", false, 45000.5], ["45,000.50", true, 45000.5],
  ["45.000", true, 45000], ["45.000", false, 45], ["45,000", false, 45000], ["0.875", true, 0.875], ["1.234.567", false, 1234567], ["1,234,567", true, 1234567],
  ["45 000,50", true, 45000.5], ["45 000,50", true, 45000.5], ["45 000", false, 45000], ["1'234.50", false, 1234.5], ["1’234", false, 1234],
  ["€ 30.000", true, 30000], ["30.000,00 €", true, 30000], ["120 zł", true, 120], ["PLN 120", false, 120], ["80%", false, 80],
  ["-120", false, -120], ["−120", false, -120], ["(120)", false, -120], ["120-", false, -120], ["4.5E+04", false, 45000], ["4,5E+04", true, 45000],
  ["", false, null], ["  ", true, null], ["-", false, null], ["–", true, null], [null, false, null], [undefined, false, null],
  ["n/a", false, undefined], ["45k", false, undefined], ["12,34,56", false, undefined], ["1.2.3", true, undefined], ["Infinity", false, undefined], ["1-2", false, undefined],
  ["45.00.000", true, undefined], [Infinity, false, undefined], [NaN, false, undefined], [7, true, 7], [0, false, 0], ["0", true, 0]]) same(number(cell, comma), value, `${JSON.stringify(cell)}, ${comma ? "comma" : "point"} file`);
const col = (cells, comma) => cells.map(numbers(cells, comma));
same(col(["0.875", "1.000", "0.5"], true), [0.875, 1, 0.5], "a column of shares with points, in a file with commas");
same(col(["1.234,56", "30.000", 12.5, ""], false), [1234.56, 30000, 12.5, null], "one cell with cents tells how the others are written");
same(col(["30.000", "28.500"], true), [30000, 28500], "the file decides when no cell does");

// ---- dates
const when = (cells, how) => cells.map(dates(cells, how));
same(when(["2024-03-31", "2024-03-31T00:00:00", "2024/3/31", "20240331", "31/03/2024", "31.3.24", "31-03-2024 00:00", 45382, "45382"]), Array(9).fill("2024-03-31"), "one day, nine ways");
same(when(["31 marzo 2024", "31-Mar-2024", "31 mar 24", "March 31, 2024", "31 de marzo de 2024", "31. März 2024", "31 marca 2024"]), Array(7).fill("2024-03-31"), "months in words, five languages");
same(when(["1 gennaio 2024", "1 mag 2024", "1 giugno 2024", "1 lug 2024", "1 Dez 2024", "1 października 2024", "1 lipca 2024", "1 enero 2024"]),
  ["2024-01-01", "2024-05-01", "2024-06-01", "2024-07-01", "2024-12-01", "2024-10-01", "2024-07-01", "2024-01-01"], "months that look alike");
same(when(["03/31/2024", "04/05/2024"]), ["2024-03-31", "2024-04-05"], "an American column: the month comes first in all of it");
same(when(["13/05/2024", "04/05/2024"]), ["2024-05-13", "2024-05-04"], "a European one");
same(when(["04/05/2024"]), ["2024-05-04"], "nothing tells: the day first");
same([["03/31/2024"], ["13/05/2024"], ["04/05/2024"], ["2024-05-04"], ["05/05/2024"]].map((c) => dates(c).first), ["month", "day", "either", "", ""], "and the page can say so");
same(when(["13/05/2024", "05/13/2024"]), ["2024-05-13", undefined], "two orders in one column: the odd one is reported");
same(when(["", null, "31/12/9999", "2099-12-31", "0001-01-01"]), [null, null, null, null, null], "no date, and the ways software writes 'no end'");
same(when(["2024-02-30", "31/04/2024", "soon", "2024", "13/13/2024", 7, "31 foo 2024", "31/03/20245"]), Array(8).fill(undefined), "not a date");
same(when(["12/05/62", "01/02/45", "30/06/01"], { latest: "2026-12-31" }), ["1962-05-12", "1945-02-01", "2001-06-30"], "short years of birth");
same(when(["01/09/27", "01/09/98"]), ["2027-09-01", "1998-09-01"], "short years of contracts");

// ---- women and men
const who = (...cells) => cells.map(genders(cells));
same(who("F", "M"), ["F", "M"]);
same(who("M", "H"), ["F", "M"], "Spanish: mujer, hombre");
same(who("H", "F"), ["M", "F"], "French: homme, femme");
same(who("D", "U"), ["F", "M"], "Italian: donna, uomo");
same(who("m", "w", "d"), ["M", "F", undefined], "German: divers is neither");
same(who("K", "M"), ["F", "M"], "Polish: kobieta, mężczyzna");
same(who("Femminile", "Maschile", "mężczyzna", "Männlich", "Mujeres", ""), ["F", "M", "M", "M", "F", null]);
same(who("1", "2"), [undefined, undefined], "numbers are not guessed");
same([genders(["F", "M"]).both, genders(["M", "M"]).both, genders(["1", "2"]).both], [true, false, false]);

// ---- countries and the rest
for (const [name, code] of [["Italia", "IT"], ["ITA", "IT"], ["it", "IT"], ["Italy (HQ)", "IT"], ["IT - Milano", "IT"], ["Polska", "PL"], ["Deutschland", "DE"], ["España", "ES"], ["Österreich", "AT"], ["Czech Republic", "CZ"],
  ["United Kingdom", "GB"], ["UK", "GB"], ["xx", "XX"], ["Northern Ireland", "Northern Ireland"], ["Brazil ", "Brazil"], ["", ""], [null, ""]]) same(country(name), code, name);
same(plain(" Łódź / Città 3 "), "lodz citta 3");
same([median([3, 1, 2]), median([4, 1, 2, 3]), median([])], [2, 2.5, NaN]);
console.log(`values: ${n} checks pass`);
