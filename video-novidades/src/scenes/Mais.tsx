import React from "react";
import { useCurrentFrame } from "remotion";
import { C, D, tw } from "../theme";
import { Card, Cena, Mono } from "../ui";

const Bloco: React.FC<{ em: number; nome: string; sub: string; children: React.ReactNode }> = ({ em, nome, sub, children }) => {
  const f = useCurrentFrame();
  return (
    <Card style={{ flex: 1, height: 450, padding: "30px 30px 0", opacity: tw(f, em, em + 12), translate: `0px ${tw(f, em, em + 22, 50, 0)}px` }}>
      <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: "-.025em", lineHeight: 1.05, whiteSpace: "nowrap" }}>{nome}</div>
      <div style={{ height: 210, display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</div>
      <div style={{ fontSize: 34, fontWeight: 600, color: C.mut, lineHeight: 1.15 }}>{sub}</div>
    </Card>
  );
};

// As três novidades menores, uma por cartão: Campeão na Liga, recap de segunda, sorte e tabela.
export const Mais: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Cena dur={D.mais} titulo="E tem mais">
      <div style={{ display: "flex", gap: 22 }}>
        <Bloco em={8} nome="Chance de título" sub="Coluna Campeão, na Liga.">
          <Mono style={{ fontSize: 150, lineHeight: 1, color: C.a, letterSpacing: "-.05em" }}>{Math.round(tw(f, 12, 44, 0, 16))}%</Mono>
        </Bloco>
        <Bloco em={44} nome="Recap da semana" sub="Toda segunda, a matéria do seu confronto.">
          <Mono style={{ fontSize: 150, lineHeight: 1, letterSpacing: "-.05em" }}>
            <span style={{ color: C.a }}>3</span>
            <span style={{ fontSize: 80, color: C.dim, margin: "0 8px" }}>×</span>
            <span style={{ color: C.b }}>5</span>
          </Mono>
        </Bloco>
        <Bloco em={80} nome="Sorte e tabela" sub="O mais sortudo e o mais azarado da liga.">
          <Mono style={{ fontSize: 92, lineHeight: 1.08, color: C.good, letterSpacing: "-.04em", opacity: tw(f, 90, 100) }}>+1,4</Mono>
          <Mono style={{ fontSize: 92, lineHeight: 1.08, color: C.bad, letterSpacing: "-.04em", opacity: tw(f, 100, 110) }}>−1,3</Mono>
        </Bloco>
      </div>
    </Cena>
  );
};
