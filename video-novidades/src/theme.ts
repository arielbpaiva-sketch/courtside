import { Easing, interpolate } from "remotion";
import { loadFont as loadGeist } from "@remotion/google-fonts/Geist";
import { loadFont as loadMono } from "@remotion/google-fonts/GeistMono";

export const UI = loadGeist("normal", { weights: ["400", "600", "700"], subsets: ["latin"] }).fontFamily;
export const NUM = loadMono("normal", { weights: ["600", "700"], subsets: ["latin"] }).fontFamily;

// cores do tema escuro do app (html[data-theme="dark"] no index.html)
export const C = {
  bg: "#0a0f1c",
  tx: "#e9eef6",
  mut: "#c5cedb",
  dim: "#aab6c7",
  a: "#fb923c",
  b: "#60a5fa",
  good: "#4ade80",
  bad: "#f87171",
  panel: "rgba(255,255,255,.055)",
  panel2: "rgba(255,255,255,.085)",
  line: "rgba(255,255,255,.1)",
  xbar: "#1e293b",
};

export const FPS = 30;
export const TOTAL = 900;
// duração de cada cena, em quadros (soma 900)
export const D = { abre: 75, honestas: 120, cabo: 165, mesa: 120, grafico: 180, mais: 165, fecho: 75 };

export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const back = Easing.bezier(0.34, 1.56, 0.64, 1);
export const tw = (f: number, from: number, to: number, a = 0, b = 1, easing: (n: number) => number = out) =>
  interpolate(f, [from, to], [a, b], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });
