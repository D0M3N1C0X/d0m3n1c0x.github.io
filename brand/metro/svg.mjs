// Shapes, animation and styles shared by the covers and the map.
import { readFileSync } from "node:fs";

export const INK = "#14181d";
export const BASE = 505; // figures stand here, just above the line
export const LEFT = 560;
export const RIGHT = 1236;
export const WIDTH = RIGHT - LEFT;
export const STRAIGHT = "M-30 520H1310";
export const MIDDLE = 'text-anchor="middle"';
export const END = 'text-anchor="end"';
export const BOLD = 'font-weight="700"';

const n = (v) => String(+(+v).toFixed(1));

export const text = (x, y, s, size, fill, more = "") =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" ${more}>${s}</text>`;
export const rect = (x, y, w, h, fill, r = 0, more = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${r ? ` rx="${r}"` : ""} ${more}/>`;
export const dot = (x, y, r, fill, more = "") =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${more}/>`;

// Two entrances: fade in, or grow from the ground up. The delay is in seconds.
export const appear = (s, delay) => `<g class="in" style="animation-delay:${delay.toFixed(2)}s">${s}</g>`;
export const grow = (s, delay) => `<g class="up" style="animation-delay:${delay.toFixed(2)}s">${s}</g>`;

const font = (file) => readFileSync(new URL(`fonts/${file}.woff2`, import.meta.url)).toString("base64");
const face = (family, file, range) =>
  `@font-face{font-family:${family};src:url(data:font/woff2;base64,${font(file)}) format("woff2");${range}}`;

export const animation = `.ln{fill:none;stroke-linecap:round;stroke-linejoin:round}
@media (prefers-reduced-motion:no-preference){.ln{stroke-dasharray:1 1;animation:dr 1.6s ease-in-out both}.in{animation:in .6s ease-out both}.up{transform-box:fill-box;transform-origin:50% 100%;animation:up .8s cubic-bezier(.2,.8,.2,1) both}.tr{animation:tr var(--t,9s) linear infinite}
@keyframes dr{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes in{from{opacity:0}}@keyframes up{from{transform:scaleY(0)}}@keyframes tr{from{stroke-dashoffset:.06}to{stroke-dashoffset:-1}}}
@media (prefers-reduced-motion:reduce){.tr{display:none}}`;

// An SVG used as an image cannot load files, so it carries its own subset of the fonts.
export const style = (withArchivo) =>
  `<style>${face("Cabin", "cabin", "font-weight:400 700")}${
    withArchivo ? face("Archivo", "archivo", "font-weight:700 800;font-stretch:75% 82%") : ""
  }
text{font-family:Cabin,sans-serif}.ar{font-family:Archivo,sans-serif}${animation}</style>`;
