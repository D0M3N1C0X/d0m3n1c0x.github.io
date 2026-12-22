// The drawing on each cover. Every figure is drawn from the project's own data (data.json, read from the
// repositories by tools/metro_data.py) and returns the route the line takes across the cover (`d`), what lies
// under the line, what lies over it, and optionally a second line (`extra`) or a line width (`lw`).
import { readFileSync } from "node:fs";
import { appear, BASE, BOLD, dot, END, grow, INK, LEFT, MIDDLE, rect, RIGHT, STRAIGHT, text, WIDTH } from "./svg.mjs";

const data = JSON.parse(readFileSync(new URL("data.json", import.meta.url), "utf8"));

export const figures = {
  "pay-transparency-readiness-kit"(b, l, h) {
    const k = [...data.payCategories].sort((a, c) => c[1] - a[1]),
      w = WIDTH / 28,
      z = 390,
      sc = 31;
    return {
      d: `M-30 520H440C520 520 510 ${z} 590 ${z}H1310`,
      under: k
        .map((r, i) => {
          const v = r[1] * sc;
          return appear(
            rect(
              LEFT + 30 + i * (w - 1) + 2,
              v > 0 ? z - v : z,
              w - 5,
              Math.max(16, Math.abs(v)),
              r[2] ? h : "#ffffff40",
              3,
            ),
            0.9 + i * 0.02,
          );
        })
        .join(""),
    };
  },
  "where-pay-transparency-bites"(b, l, h) {
    const k = [...data.payGaps].sort((a, c) => c[2] - a[2]),
      Y = (i) => 38 + i * 16.4,
      Xx = (v) => LEFT + 20 + ((v + 1) / 24) * (WIDTH - 30);
    return {
      d: STRAIGHT,
      over: k
        .map((r, i) => {
          const u = r[2] > r[1],
            c = u ? h : "#ffffff70";
          return appear(
            `<path d="M${Xx(r[1]).toFixed(1)} ${Y(i)}H${Xx(r[2]).toFixed(1)}" stroke="${c}" stroke-width="7" stroke-linecap="round"/>` +
              dot(Xx(r[1]), Y(i), 5.4, b, `stroke="${c}" stroke-width="3.4"`) +
              dot(Xx(r[2]), Y(i), 6.6, u ? "#fff" : "#ffffff90"),
            0.8 + i * 0.03,
          );
        })
        .join(""),
    };
  },
  "hr-people-analytics"(b, l, h) {
    const Xx = (m) => 590 + (m / 36) * 690,
      Y = (v) => 70 + (100 - v) * 7.6;
    let p = "",
      a = [];
    data.survival.forEach(([m, v], i) => {
      if (i % 3 === 0) a.push([Xx(m), Y(v)]);
    });
    p = a.map((q) => q.map((n) => n.toFixed(1)).join(" ")).join("L") + "L1310 " + (a[a.length - 1][1] + 4).toFixed(1);
    const v = (m) => data.survival.find((k) => k[0] === m)[1];
    return {
      d: `M-30 520H400C560 520 470 70 ${p}`,
      under: appear(`<path d="M${p}V640H590Z" fill="${h}" opacity=".32"/>`, 1),
      over: appear(
        dot(Xx(12), Y(v(12)), 15, b, `stroke="#fff" stroke-width="9"`) +
          text(Xx(12) - 14, Y(v(12)) + 160, "77", 150, "#fff", BOLD) +
          text(1244, Y(v(36)) + 150, "65", 120, h, BOLD + " " + END),
        1.5,
      ),
    };
  },
  "excel-twin"(b) {
    const n = (y, s, c, l, d) =>
      appear(
        dot(620, y - 52, 14, b, `stroke="${c}" stroke-width="9"`) +
          text(662, y, `34.2<tspan fill="${c}">${s}</tspan>`, 196, "#fff", BOLD + ' letter-spacing="-5"') +
          text(670, y + 44, l, 27, "#b8c1cb"),
        d,
      );
    return {
      d: "M-30 520H380C520 520 470 400 606 400",
      extra: `<path class="ln" pathLength="1" d="M380 520C560 520 440 168 606 168" stroke="#FF7A70"/>`,
      over:
        n(220, "4", "#FF7A70", "Python, round(34.245, 2)", 1.2) +
        n(452, "5", "#fff", "Excel, =ROUND(34.245, 2)", 1.5),
    };
  },
  "job-search-agent"() {
    const R = [
        ["ZURICH", "+78%"],
        ["AMSTERDAM", "+49%"],
        ["BERLIN", "+39%"],
        ["VIENNA", "+28%"],
        ["PARIS", "+17%"],
        ["MADRID", "+4%"],
      ],
      w = (WIDTH - 36) / 15,
      rh = 74;
    return {
      d: STRAIGHT,
      under:
        rect(LEFT, 34, WIDTH, 480, "#1C2026", 20) +
        R.map((r, i) =>
          appear(
            [...(r[0].padEnd(11) + r[1].padStart(4))]
              .map((c, j) => {
                const x = LEFT + 18 + j * w,
                  y = 52 + i * rh,
                  on = i === 2;
                return (
                  rect(x + 2, y, w - 4, 60, on ? "#fff" : "#2F3540", 5) +
                  rect(x + 2, y + 29, w - 4, 2, on ? "#b9bec4" : "#14171c") +
                  text(
                    x + w / 2,
                    y + 43,
                    c === " " ? "" : c,
                    38,
                    on ? INK : "#F4F4F1",
                    MIDDLE + ' class="ar" font-weight="700" style="font-stretch:80%"',
                  )
                );
              })
              .join(""),
            0.7 + i * 0.15,
          ),
        ).join(""),
    };
  },
  "pompei-stratificata"(b, l, h) {
    const m = 22,
      c = (x, dp, n) => {
        const w = 300,
          G = BASE,
          top = G - dp * m,
          hx = x + 80,
          hw = 140,
          k = dp < 9,
          r = G - 7.4 * m;
        return (
          grow(rect(x, top, w, dp * m + 8, h), 0.6) +
          `<g fill="none" stroke-width="7" stroke-linejoin="round"><path stroke="${k ? INK : "#fff"}" d="M${hx} ${k ? top : G}V${r}L${hx + hw / 2} ${r - 36}L${hx + hw} ${r}V${k ? top : G}"/><path stroke="#fff" d="M${hx} ${G}V${k ? top : r}M${hx + hw} ${G}V${k ? top : r}M${hx} ${G - 4 * m}H${hx + hw}"/></g>` +
          text(x + w / 2, top - (k ? 120 : 16), `${n} ${dp} m`, 33, INK, MIDDLE + BOLD.replace("font", " font"))
        );
      };
    return { d: STRAIGHT, under: c(580, 5, "Pompeii") + c(910, 20, "Herculaneum") };
  },
  "engagement-survey-analytics"(b, l, h) {
    const p = (y, n, q) =>
      Array.from({ length: 100 }, (_, i) =>
        dot(LEFT + 17 + (i % 20) * 34, y + Math.floor(i / 20) * 34, i < n ? 13 : 10, i < n ? "#fff" : "#ffffff36"),
      ).join("");
    return {
      d: STRAIGHT,
      over:
        appear(text(LEFT + 4, 66, "Lowest-scoring teams", 31, "#fff", BOLD) + p(102, 15), 0.8) +
        appear(text(LEFT + 4, 304, "Highest-scoring teams", 31, "#fff", BOLD) + p(338, 7), 1.2),
    };
  },
  "retention-uplift"() {
    const n = 78,
      s = WIDTH / n;
    let a = "",
      c = "";
    [...data.persuadable].forEach((q, i) => {
      const x = LEFT + ((i % n) + 0.5) * s,
        y = 52 + Math.floor(i / n) * s * 1.12;
      if (q === "1") c += dot(x, y, 8.5, "#fff");
      else a += `M${x.toFixed(0)} ${y.toFixed(0)}h0`;
    });
    return {
      d: STRAIGHT,
      under:
        `<path d="${a}" stroke="#A9BCFF" stroke-opacity=".6" stroke-width="3.6" stroke-linecap="round"/>` +
        appear(c, 1.1),
    };
  },
  "equal-value-pay-ranges"(b, l, h) {
    const M = Math.max(...data.payRanges.map((e) => e[2])),
      Y = (v) => 520 - (v / M) * 470,
      w = (WIDTH + 10) / 7,
      xx = (i) => LEFT + 20 + (i + 0.5) * w;
    let q = 0,
      m = data.payRanges.map((e, i) => [xx(i), Y(e[1])]);
    let d = `M-30 520H400C480 520 500 ${m[0][1].toFixed(0)} ${m[0].map((n) => n.toFixed(1)).join(" ")}`;
    for (let i = 1; i < 7; i++) {
      const [a, c] = [m[i - 1], m[i]],
        k = w * 0.45;
      d += `C${(a[0] + k).toFixed(1)} ${a[1].toFixed(1)} ${(c[0] - k).toFixed(1)} ${c[1].toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
    }
    d += "H1310";
    return {
      d,
      lw: 14,
      under: data.payRanges
        .map((e, i) => grow(rect(xx(i) - w / 2 + 5, Y(e[2]), w - 10, Y(e[0]) - Y(e[2]), h, 8), 0.6 + i * 0.1))
        .join(""),
      over: appear(
        data.payPositions
          .map(([gg, s, st]) => {
            q = (q * 37 + 17) % 101;
            const y = Y(s);
            return y < 20 ? "" : dot(xx(gg) - w / 2 + 12 + (q / 101) * (w - 24), y, 3, st === "Within" ? b : "#fff");
          })
          .join(""),
        1.4,
      ),
    };
  },
  "job-architecture-and-levelling"(b, l, h) {
    const c = 66,
      w = WIDTH / 7;
    return {
      d: STRAIGHT,
      under: [1, 2, 3, 4, 5, 6, 7]
        .map((k, i) =>
          Array.from({ length: data.rolesByGrade[k] }, (_, j) =>
            appear(
              rect(LEFT + i * w + 8, BASE - (j + 1) * c + 3, w - 16, c - 7, k === 5 ? "#fff" : h, 10),
              0.6 + i * 0.08 + j * 0.05,
            ),
          ).join(""),
        )
        .join(""),
    };
  },
  "controlli-cedolini"(b, l, h) {
    const n = 14,
      w = WIDTH / n,
      r = 35.6;
    return {
      d: STRAIGHT,
      under: data.payslipErrors
        .map((f, i) => {
          const x = LEFT + (i % n) * w + 3,
            y = 40 + Math.floor(i / n) * r;
          return rect(x, y, w - 6, r - 6, f ? "#fff" : "#ffffff2b", 4);
        })
        .join(""),
      over: appear(
        data.payslipErrors
          .map((f, i) =>
            f ? rect(LEFT + (i % n) * w + 10, 40 + Math.floor(i / n) * r + 9, w - 20, r - 24, "#D7261E", 3) : "",
          )
          .join(""),
        1.3,
      ),
    };
  },
  "ai-act-hr-readiness-kit"(b, l, h) {
    const w = WIDTH / 3,
      r = 115;
    return {
      d: STRAIGHT,
      under: Array.from({ length: 12 }, (_, i) => {
        const x = LEFT + (i % 3) * w + 6,
          y = 40 + Math.floor(i / 3) * r,
          ww = w - 12,
          hh = r - 12;
        return appear(
          i === 0
            ? rect(x, y, ww, hh, "#D7261E", 16) + text(x + ww / 2, y + 71, "Stop", 58, "#fff", MIDDLE + " " + BOLD)
            : i < 8
              ? rect(x, y, ww, hh, h, 16) + text(x + ww / 2, y + 63, "High-risk", 36, b, MIDDLE + " " + BOLD)
              : rect(x + 2, y + 2, ww - 4, hh - 4, "none", 15, 'stroke="#ffffff66" stroke-width="4"'),
          0.6 + i * 0.07,
        );
      }).join(""),
    };
  },
  "workforce-cost-model"(b) {
    const Y = (v) => 430 - ((v - 184) / 23) * 330,
      a = 740;
    return {
      d: `M-30 520H430C540 520 500 ${Y(185.5).toFixed(0)} 610 ${Y(185.5).toFixed(0)}H${a}L1310 ${(Y(192.9) - 6).toFixed(0)}`,
      under: appear(`<path d="M${a} ${Y(185.5)}L1310 ${Y(208)}V${Y(184.3)}Z" fill="#fff" opacity=".5"/>`, 1.2),
      over: appear(
        dot(a, Y(185.5), 17, b, `stroke="${INK}" stroke-width="10"`) +
          text(a - 26, Y(185.5) - 40, "€185.5M", 46, INK, BOLD + " " + END) +
          text(1236, Y(207) - 22, "€207.0M", 46, INK, BOLD + " " + END) +
          text(1236, Y(192.9) - 30, "€192.9M", 62, INK, BOLD + " " + END) +
          text(1236, Y(184.4) + 58, "€184.4M", 46, INK, BOLD + " " + END),
        1.5,
      ),
    };
  },
  "strategic-workforce-plan"(b) {
    const v = [3443, ...data.workforcePlan.map((x) => x[1])],
      e = [3443, ...data.workforcePlan.map((x) => x[0])],
      w = WIDTH / 4,
      H = (n) => (n / 3639) * 450;
    return {
      d: STRAIGHT,
      under: v
        .map(
          (n, i) =>
            grow(rect(LEFT + i * w + 5, BASE - H(e[i]), w - 10, H(e[i]) + 6, "#ffffff9c", 14), 0.6 + i * 0.15) +
            grow(rect(LEFT + i * w + 5, BASE - H(n), w - 10, H(n) + 6, INK, 14), 0.8 + i * 0.15) +
            appear(
              text(LEFT + i * w + w / 2, BASE - H(n) + 64, n.toLocaleString("en"), 50, "#fff", MIDDLE + " " + BOLD),
              1.3 + i * 0.15,
            ),
        )
        .join(""),
    };
  },
  "recruiting-funnel-analytics"(b, l, h) {
    const v = data.funnel,
      k = 330 / v[0],
      cy = 275,
      n = ["CV screen", "Phone", "Interview", "Offer", "Hired"],
      a = [650, 850, 975, 1095, 1310],
      o = [790, 925, 1045, 1150],
      p = v.map((q) => Math.max(8, q * k) / 2),
      f = (q) => q.toFixed(1),
      lx = [0, 866, 966, 1076, 1194];
    // half outline: flat over [a[i-1]..o[i]] then eased to the next stage
    const fl = [
      [650, 740],
      [820, 905],
      [935, 1010],
      [1050, 1130],
      [1160, 1310],
    ];
    let up1 = `M560 ${cy - 15}C610 ${cy - 15} 590 ${f(cy - p[0])} 650 ${f(cy - p[0])}H740`,
      dn = "";
    for (let i = 1; i < 5; i++) {
      const m = (fl[i - 1][1] + fl[i][0]) / 2;
      up1 += `C${m} ${f(cy - p[i - 1])} ${m} ${f(cy - p[i])} ${fl[i][0]} ${f(cy - p[i])}H${fl[i][1]}`;
    }
    for (let i = 4; i > 0; i--) {
      const m = (fl[i - 1][1] + fl[i][0]) / 2;
      dn += `H${fl[i][0]}C${m} ${f(cy + p[i])} ${m} ${f(cy + p[i - 1])} ${fl[i - 1][1]} ${f(cy + p[i - 1])}`;
    }
    return {
      d: `M-30 520H400C520 520 470 ${cy} 580 ${cy}`,
      under: appear(
        `<path d="${up1}V${f(cy + p[4])}${dn}H650C590 ${f(cy + p[0])} 610 ${cy + 15} 560 ${cy + 15}Z" fill="#fff"/>`,
        0.9,
      ),
      over: appear(
        text(622, cy + 14, v[0].toLocaleString("en"), 46, b, BOLD) +
          [1, 2, 3, 4]
            .map(
              (i) =>
                text(
                  lx[i],
                  cy - p[i] - (i < 4 ? 52 : 50),
                  v[i].toLocaleString("en"),
                  i === 4 ? 60 : 33,
                  "#fff",
                  MIDDLE + " " + BOLD,
                ) + text(lx[i], cy - p[i] - 22, n[i], 24, h, MIDDLE),
            )
            .join(""),
        1.3,
      ),
    };
  },
  "vimeo-growth-case"(b) {
    const s = 440,
      q = s / Math.sqrt(120);
    return {
      d: STRAIGHT,
      under:
        grow(rect(RIGHT - s, BASE - s, s, s + 6, "#F2B41B"), 0.7) +
        grow(rect(RIGHT - s - q - 26, BASE - q, q, q + 6, "#FF7A70"), 0.6) +
        appear(
          text(RIGHT - s + 30, BASE - s + 150, "120×", 160, INK, BOLD) +
            text(RIGHT - s + 36, BASE - 28, "Enterprise", 32, INK, BOLD) +
            text(RIGHT - s - 24, BASE - q - 20, "Self-Serve", 28, "#fff", END),
          1.2,
        ),
    };
  },
  "firenze-1216-citta"(b, l, h) {
    const P = [...data.florence.muro, ...data.florence.pal],
      mm = (f, j) => f(...P.map((p) => p[j])),
      a = mm(Math.min, 0),
      c = mm(Math.max, 0),
      e = mm(Math.min, 1),
      f = mm(Math.max, 1),
      k = Math.min(700 / (c - a), 500 / (f - e)),
      Tt = (p) => [(915 + (p[0] - (a + c) / 2) * k).toFixed(1), (275 + (p[1] - (e + f) / 2) * k).toFixed(1)],
      L = (p) => p.map((q) => Tt(q).join(" ")).join("L");
    let M = data.florence.muro.map(Tt);
    if (+M[0][0] > +M[M.length - 1][0]) M.reverse();
    return {
      d: `M-30 520H330C470 520 ${(+M[0][0] - 90).toFixed(0)} ${(+M[0][1] + 70).toFixed(0)} ${M.map((q) => q.join(" ")).join("L")}`,
      lw: 20,
      under: `<linearGradient id="fd"><stop offset=".42" stop-color="#000"/><stop offset=".56" stop-color="#fff"/></linearGradient><mask id="mk" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="640"><rect width="1280" height="640" fill="url(#fd)"/></mask><path mask="url(#mk)" d="M${L(data.florence.fiume)}Z" fill="#7FA0B8"/><path d="${data.florence.vie.map((v) => "M" + L(v)).join("")}" fill="none" stroke="${h}" stroke-width="3.4" stroke-linecap="round"/><path d="M${L(data.florence.pal)}" fill="none" stroke="${INK}" stroke-width="7" stroke-dasharray="3 10"/>`,
    };
  },
  spinwall() {
    const c = ["#2440C8", "#1FC48F", "#D7261E", "#F2B41B", "#B06BE8"],
      s = 360,
      cx = 900,
      y = BASE - s,
      sk = (x, w, dn, f, d) =>
        appear(
          `<path d="M${x} ${y + (dn > 0 ? 0 : 44)}L${x + w} ${y + (dn > 0 ? 44 : 0)}V${BASE}H${x}Z" fill="${f}"/>`,
          d,
        );
    return {
      d: STRAIGHT,
      under:
        sk(566, 84, 1, c[0], 0.6) +
        sk(640, 88, 1, c[1], 0.75) +
        sk(1150, 84, -1, c[4], 0.6) +
        sk(1072, 88, -1, c[3], 0.75) +
        appear(
          rect(cx - s / 2, y, s, s, c[2]) +
            dot(cx, y + s / 2, 132, INK) +
            dot(cx, y + s / 2, 104, "none", 'stroke="#3a424d" stroke-width="3"') +
            dot(cx, y + s / 2, 78, "none", 'stroke="#3a424d" stroke-width="3"') +
            dot(cx, y + s / 2, 44, "#F4F4F1") +
            dot(cx, y + s / 2, 8, INK),
          1,
        ),
    };
  },
};
