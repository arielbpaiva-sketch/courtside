import React from "react";
import { Easing, useCurrentFrame } from "remotion";
import { C, D, NUM, tw } from "../theme";
import { Card, Cena, Mono } from "../ui";

const GW = 1080;
const GH = 380;
const y = (v: number) => ((72 - v) / 36) * GH; // escala de 36% a 72%
const ANTES = [50, 49, 50, 52, 51, 50, 51, 52, 51, 50, 51, 52, 51, 51];
const QUEDA = [51, 49, 46, 44, 43, 43];
const X0 = 70;
const XQ = 640; // onde o adversário contrata
const XF = 820;
const ptsAntes = ANTES.map((v, i) => [X0 + ((XQ - X0) * i) / (ANTES.length - 1), y(v)]);
const ptsQueda = QUEDA.map((v, i) => [XQ + ((XF - XQ) * i) / (QUEDA.length - 1), y(v)]);
const d = (p: number[][]) => p.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`).join(" ");
const AVISO = 86;

// A linha da chance desde segunda e o aviso de contratação do adversário, com o exemplo real da liga.
export const Grafico: React.FC = () => {
  const f = useCurrentFrame();
  const t1 = tw(f, 12, 70, 0, 1, Easing.inOut(Easing.cubic));
  const t2 = tw(f, AVISO + 8, AVISO + 34, 0, 1, Easing.inOut(Easing.cubic));
  const i1 = t1 * (ptsAntes.length - 1);
  const i2 = t2 * (ptsQueda.length - 1);
  const lerp = (p: number[][], i: number) => {
    const k = Math.min(p.length - 2, Math.floor(i));
    const r = i - k;
    return [p[k][0] + (p[k + 1][0] - p[k][0]) * r, p[k][1] + (p[k + 1][1] - p[k][1]) * r];
  };
  const ponta = t2 > 0 ? lerp(ptsQueda, i2) : lerp(ptsAntes, i1);
  const valor = t2 > 0 ? Math.round(51 - 8 * t2) : 51;
  return (
    <Cena dur={D.grafico} titulo="A semana em gráfico" legenda="E o aviso quando o adversário contrata." legendaEm={AVISO + 6}>
      <Card style={{ height: 450, padding: "34px 40px", position: "relative" }}>
        <svg width={GW} height={GH} style={{ overflow: "visible" }}>
          <line x1={X0} x2={GW} y1={y(50)} y2={y(50)} stroke="rgba(255,255,255,.3)" strokeWidth={3} strokeDasharray="10 12" />
          <text x={0} y={y(50) + 11} fill={C.dim} fontFamily={NUM} fontWeight={700} fontSize={30}>50%</text>
          {["seg", "ter", "qua", "qui"].map((dia, i) => (
            <text key={dia} x={X0 + i * 250} y={GH + 2} fill={C.dim} fontSize={28} fontWeight={600}>{dia}</text>
          ))}
          <path d={d(ptsAntes)} fill="none" stroke={C.a} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t1} />
          {t2 > 0 ? <path d={d(ptsQueda)} fill="none" stroke={C.a} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t2} /> : null}
          {f >= 12 ? <circle cx={ponta[0]} cy={ponta[1]} r={15} fill={C.a} stroke="#0a0f1c" strokeWidth={5} /> : null}
        </svg>
        <Mono style={{ position: "absolute", left: 40 + ponta[0] + 28, top: 34 + ponta[1] - 34, fontSize: 60, lineHeight: 1, color: t2 > 0.5 ? C.bad : C.a, letterSpacing: "-.04em", opacity: tw(f, 16, 26) }}>
          {valor}%
        </Mono>
        <div
          style={{
            position: "absolute",
            right: 34,
            top: 28,
            width: 600,
            padding: "22px 28px 24px",
            borderRadius: 20,
            background: "rgba(17,24,39,.96)",
            border: "1.5px solid rgba(255,255,255,.14)",
            borderLeft: `8px solid ${C.bad}`,
            boxShadow: "0 16px 40px rgba(0,0,0,.55)",
            opacity: tw(f, AVISO, AVISO + 10),
            translate: `0px ${tw(f, AVISO, AVISO + 18, -40, 0)}px`,
          }}
        >
          <div style={{ fontSize: 33, fontWeight: 700, lineHeight: 1.18 }}>Biguacu Bulls contratou<br />Brandin Podziemski</div>
          <div style={{ fontSize: 34, fontWeight: 600, color: C.mut, marginTop: 12 }}>
            sua chance <Mono>51%</Mono> → <Mono style={{ color: C.bad }}>43%</Mono>
          </div>
        </div>
      </Card>
    </Cena>
  );
};
