import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { C, D, UI, tw } from "../theme";
import { Logo } from "../ui";

// Abertura e fecho mostram a mesma logo no mesmo lugar: o último quadro do vídeo emenda no primeiro.
const Palco: React.FC<{ logoOp: number; logoScale: number; sub: string; subOp: number; subY: number; phase: number }> = ({ logoOp, logoScale, sub, subOp, subY, phase }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: UI }}>
    <div style={{ translate: "0px -36px", opacity: logoOp, scale: String(logoScale) }}>
      <Logo size={150} phase={phase} />
    </div>
    <div style={{ position: "absolute", top: 420, left: 0, right: 0, textAlign: "center", fontSize: 60, fontWeight: 600, letterSpacing: "-.02em", color: C.mut, opacity: subOp, translate: `0px ${subY}px` }}>
      {sub}
    </div>
  </AbsoluteFill>
);

export const Abre: React.FC = () => {
  const f = useCurrentFrame();
  const sai = tw(f, D.abre - 12, D.abre - 1, 1, 0, Easing.in(Easing.quad));
  return <Palco phase={0} logoOp={sai} logoScale={tw(f, D.abre - 12, D.abre - 1, 1, 0.94, Easing.in(Easing.quad))} sub="O que mudou" subOp={tw(f, 8, 22) * sai} subY={tw(f, 8, 26, 18, 0)} />;
};

export const Fecho: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Palco
      phase={0}
      logoOp={tw(f, 0, 14)}
      logoScale={tw(f, 0, 22, 0.9, 1)}
      sub="Tudo isso já está no ar."
      subOp={tw(f, 10, 22) * tw(f, D.fecho - 16, D.fecho - 4, 1, 0, Easing.in(Easing.quad))}
      subY={tw(f, 10, 28, 18, 0)}
    />
  );
};
