import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { C, NUM, TOTAL, UI, tw } from "./theme";

// fundo do app: quase preto azulado, brilho laranja à esquerda e azul à direita. O movimento fecha em 900 quadros.
// O brilho roxo saiu do app na 2.9.0: dali em diante, os vídeos passam roxo={false}.
export const Fundo: React.FC<{ roxo?: boolean }> = ({ roxo = true }) => {
  const f = useCurrentFrame();
  const w = Math.sin((2 * Math.PI * f) / TOTAL);
  const w2 = Math.cos((2 * Math.PI * 2 * f) / TOTAL);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill
        style={{
          background:
            `radial-gradient(circle at ${4 + 3 * w}% ${38 + 6 * w2}%, rgba(251,146,60,${0.4 + 0.05 * w2}) 0, transparent 34%),` +
            `radial-gradient(circle at ${96 - 3 * w}% ${36 - 6 * w2}%, rgba(96,165,250,${0.46 - 0.05 * w2}) 0, transparent 34%)` +
            (roxo ? `,radial-gradient(circle at 50% 118%, rgba(124,58,237,.24) 0, transparent 46%)` : ""),
        }}
      />
    </AbsoluteFill>
  );
};

export const Logo: React.FC<{ size: number; phase?: number }> = ({ size, phase = 0 }) => {
  const f = (useCurrentFrame() + phase) % 75;
  const dot = size * 0.3;
  return (
    <div style={{ fontFamily: UI, fontWeight: 700, fontSize: size, letterSpacing: "-.03em", lineHeight: 1, color: C.tx, display: "flex", alignItems: "baseline" }}>
      courtside
      <span style={{ position: "relative", width: dot, height: dot, marginLeft: size * 0.04, borderRadius: "50%", background: C.a, display: "inline-block" }}>
        <span
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            background: C.a,
            opacity: tw(f, 0, 44, 0.55, 0, Easing.out(Easing.quad)),
            scale: String(tw(f, 0, 44, 1, 3.4, Easing.out(Easing.quad))),
          }}
        />
      </span>
    </div>
  );
};

export const Card: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div
    style={{
      background: "rgba(16,23,40,.72)",
      border: `1.5px solid ${C.line}`,
      borderRadius: 26,
      boxShadow: "0 14px 40px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.07)",
      ...style,
    }}
  >
    {children}
  </div>
);

// moldura de cena: título em cima, peça da interface no meio, legenda embaixo. Some sozinha nos últimos quadros.
export const Cena: React.FC<{ dur: number; titulo: string; legenda?: string; legendaEm?: number; children: React.ReactNode }> = ({
  dur,
  titulo,
  legenda,
  legendaEm = 22,
  children,
}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily: UI, color: C.tx, opacity: tw(f, dur - 10, dur - 1, 1, 0, Easing.in(Easing.quad)) }}>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: 40,
          fontSize: 70,
          fontWeight: 700,
          letterSpacing: "-.03em",
          lineHeight: 1,
          opacity: tw(f, 0, 12),
          translate: `0px ${tw(f, 0, 18, 26, 0)}px`,
        }}
      >
        {titulo}
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 140, height: 450, opacity: tw(f, 4, 16), translate: `0px ${tw(f, 4, 24, 34, 0)}px` }}>{children}</div>
      {legenda ? (
        <div
          style={{
            position: "absolute",
            left: 60,
            right: 60,
            top: 612,
            fontSize: 44,
            fontWeight: 600,
            letterSpacing: "-.015em",
            lineHeight: 1.1,
            color: C.mut,
            opacity: tw(f, legendaEm, legendaEm + 14),
            translate: `0px ${tw(f, legendaEm, legendaEm + 18, 16, 0)}px`,
          }}
        >
          {legenda}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const Mono: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <span style={{ fontFamily: NUM, fontWeight: 700, ...style }}>{children}</span>
);
