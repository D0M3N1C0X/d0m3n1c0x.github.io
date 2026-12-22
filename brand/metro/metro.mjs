// Draws the covers of the repositories and the map of the portfolio, as one metro network (network.json).
//
//   node brand/metro/metro.mjs OUT                 every cover, as OUT/<repository>.svg, and OUT/map.svg
//   import { cover } from "./metro.mjs"            one cover, also for a station that is not on the map
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { figures } from "./figures.mjs";
import { animation, appear, BOLD, dot, END, INK, MIDDLE, rect, style, text } from "./svg.mjs";

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
export const network = read("network.json");
const { lines, stations } = network;
const miniatures = read("stations.json");

const PAPER = "#ffffff";
const TRAIN = { tools: "#F2B41B" }; // elsewhere the train takes the colour of the track

// The stations next to this one, on every line that stops here.
const neighbours = (id) => {
  const found = [];
  for (const [line, { stops }] of Object.entries(lines)) {
    const i = stops.indexOf(id);
    if (i < 0) continue;
    for (const next of [stops[i - 1], stops[i + 1]])
      if (next && !found.some(([seen]) => seen === next)) found.push([next, line]);
  }
  return found;
};

export const cover = (id, station = stations[id], figure = figures[id]) => {
  const line = lines[station.line];
  const { background, ink, tint, track } = line;
  const drawn = figure(background, ink, tint);
  const width = drawn.lw || 30;
  const abroadway = id === "job-search-agent"; // keeps the lettering of its own departures board
  const titleSize = station.titleSize || (abroadway ? 84 : 74);
  const titleStyle = abroadway
    ? 'class="ar" font-weight="780" style="font-stretch:76%" letter-spacing="-1.5"'
    : `${BOLD} letter-spacing="-1"`;
  const textTop = 108 + (station.title.length - 1) * 76 + 52;

  const near = neighbours(id).sort((a, b) => (b[1] === station.line) - (a[1] === station.line));
  const advance = ([next]) => stations[next].name.length * 12 + 52;
  const squeeze = Math.min(1, 730 / near.reduce((sum, stop) => sum + advance(stop), 0));
  let x = 560;
  const connections = near.map((stop) => {
    const [next, via] = stop;
    const colour = lines[via].track === background ? ink : lines[via].track;
    const drawing =
      text(x + 26, 601, stations[next].name, 25, ink) +
      dot(x + 8, 593, 8, colour, `stroke="${ink}" stroke-width="3"`);
    x += advance(stop) * squeeze;
    return drawing;
  });

  const credit = station.credit ? text(1236, 603, station.credit, 19, ink, `${END} opacity=".8"`) : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640" width="1280" height="640" role="img" aria-label="${station.title.join(" ")} ${station.text.join(" ")}">${style(abroadway)}
${rect(0, 0, 1280, 640, background)}<path d="${drawn.d}" fill="none" stroke="${ink === "#fff" ? "#fff" : "#000"}" stroke-opacity=".07" stroke-width="190" stroke-linejoin="round" stroke-linecap="round"/>${drawn.under || ""}
<g stroke="${ink}" stroke-width="${width}">${drawn.extra || ""}<path class="ln" pathLength="1" d="${drawn.d}"/></g>
<path class="tr" pathLength="1" d="${drawn.d}" fill="none" stroke="${TRAIN[station.line] || track}" stroke-width="${(width * 0.42).toFixed(1)}" stroke-linecap="round" stroke-dasharray=".05 2" stroke-dashoffset=".06"/>
${drawn.over || ""}${dot(84, 520, 30, background, `stroke="${ink}" stroke-width="13"`)}
${station.title.map((s, i) => text(54, 108 + i * 76, s, titleSize, ink, titleStyle)).join("")}
${station.text.map((s, i) => text(56, textTop + i * 36, s, 28, ink, 'font-weight="500"')).join("")}
${text(56, 604, station.name, 34, ink, BOLD)}${connections.join("")}${credit}</svg>
`;
};

const NIGHT = "#141A46";
const MUTED = "#C3CBF0";
const R = 58;

// Three stations are redrawn for the small size; the others reuse the figure in stations.json.
const signs = {
  "excel-twin": (x, y) =>
    rect(x - R, y - R, 2 * R, R, "#2B3038") +
    rect(x - R, y, 2 * R, R, "#F4F4F1") +
    text(x, y - 13, '34.2<tspan fill="#FF7A70">4</tspan>', 37, "#fff", `${MIDDLE} ${BOLD}`) +
    text(x, y + 40, "34.25", 37, INK, `${MIDDLE} ${BOLD}`),
  "job-search-agent": (x, y) =>
    ["ZURICH", "BERLIN", "PARIS"]
      .map((city, i) => {
        const top = y - 46 + i * 32;
        const lit = i === 1;
        return (
          rect(x - R + 2, top, 2 * R - 4, 28, lit ? "#fff" : "#343B47", 3) +
          rect(x - R + 2, top + 13.4, 2 * R - 4, 1.2, lit ? "#b9bec4" : "#1C2026") +
          text(
            x,
            top + 21.5,
            city,
            22,
            lit ? INK : "#fff",
            `${MIDDLE} class="ar" font-weight="700" style="font-stretch:80%" letter-spacing="3"`,
          )
        );
      })
      .join(""),
  "vimeo-growth-case": (x, y) =>
    rect(x - 24, y - 34, 62, 62, "#F2B41B") +
    text(x + 7, y - 8, "120×", 23, INK, `${MIDDLE} ${BOLD}`) +
    rect(x - 35, y + 22.5, 5.7, 5.7, "#FF7A70"),
};
const GROUND = { "job-search-agent": "#1C2026", "excel-twin": "#2B3038" };

// On the site the map sits inside the page: its styles must not reach the rest of it.
const scoped = animation.replace(/(^|[{}\n])\.(ln|in|up|tr)\b/g, "$1.metro .$2");

// With `link` the map is part of a page: every station is a link, the page brings the fonts and writes the name.
// Without it the map is an image that stands on its own.
export const map = ({ link } = {}) => {
  const route = ({ stops }) => "M" + stops.map((id) => stations[id].at.join(" ")).join("L");
  const all = Object.entries(lines);
  const tracks = all
    .map(
      ([, line]) => `<path class="ln" pathLength="1" d="${route(line)}" stroke="${line.track}" stroke-width="24"/>`,
    )
    .join("");
  const trains = all
    .map(
      ([, line], i) =>
        `<path class="tr" style="--t:${(7 + i * 1.7).toFixed(1)}s" pathLength="1" d="${route(line)}" fill="none" stroke="${NIGHT}" stroke-width="9" stroke-linecap="round" stroke-dasharray=".07 2" stroke-dashoffset=".08"/>`,
    )
    .join("");
  const halo = `${MIDDLE} stroke="${NIGHT}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"`;
  const stops = Object.entries(stations).map(([id, station], i) => {
    const [x, y] = station.at;
    const whole = id === "hr-people-analytics"; // this curve fills the disc edge to edge
    const figure = signs[id]
      ? signs[id](x, y)
      : `<svg x="${x - R}" y="${y - R}" width="${2 * R}" height="${2 * R}" viewBox="${whole ? "-20 -20 520 520" : "-95 -95 590 590"}">${miniatures[id]}</svg>`;
    const drawing =
      dot(x, y, R + 4, NIGHT) +
      `<clipPath id="stop-${id}"><circle cx="${x}" cy="${y}" r="${R}"/></clipPath><g clip-path="url(#stop-${id})">` +
      rect(x - R, y - R, 2 * R, 2 * R, GROUND[id] || lines[station.line].background) +
      `${figure}</g>` +
      dot(x, y, R, "none", `class="ring" stroke="${PAPER}" stroke-width="7"`) +
      text(x, y + R + 24, station.name, 21, "#fff", `${halo} ${BOLD}`) +
      text(x, y + R + 46, station.result, 18, MUTED, `${halo} font-weight="500"`);
    return appear(
      link ? `<a href="${link(id)}" aria-label="${station.name}: ${station.result}">${drawing}</a>` : drawing,
      0.5 + i * 0.05,
    );
  });
  const label = `${network.owner}. Map of ${stops.length} projects on ${all.length} lines`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" ${link ? `class="metro" role="group"` : `width="1280" height="800" role="img"`} aria-label="${label}">${link ? `<style>${scoped}</style>` : style(true)}
${rect(0, 0, 1280, 800, NIGHT)}<g fill="none" stroke="#fff" stroke-opacity=".035" stroke-width="150" stroke-linejoin="round">${["eu-rules", "budget"].map((id) => `<path d="${route(lines[id])}"/>`).join("")}</g>
${tracks}${trains}
${stops.join("\n")}
${link ? "" : text(42, 92, network.owner, 66, "#fff", `${BOLD} letter-spacing="-1"`) + text(45, 138, network.tagline, 26, MUTED, 'font-weight="500"')}</svg>
`;
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2];
  if (!out) throw new Error("usage: node brand/metro/metro.mjs OUT");
  mkdirSync(out, { recursive: true });
  for (const id of Object.keys(stations)) writeFileSync(`${out}/${id}.svg`, cover(id));
  writeFileSync(`${out}/map.svg`, map());
  writeFileSync(`${out}/map-inline.svg`, map({ link: (id) => `#${id}` }));
  console.log(`${Object.keys(stations).length} covers and the map in ${out}`);
}
