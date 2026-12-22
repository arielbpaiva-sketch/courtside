import React from "react";
import { useCurrentFrame } from "remotion";
import { C, D, back, tw } from "../theme";
import { Card, Cena, Mono } from "../ui";

const CATS: [string, number][] = [["FG%", 36], ["FT%", 65], ["3PM", 84], ["REB", 17], ["AST", 61], ["STL", 27], ["BLK", 34], ["TO", 53], ["PTS", 52]];
const W = 1056;

// Cabo de guerra da Home (você em laranja, adversário em azul, risco nos 50%) e a chance de cada categoria.
export const Cabo: React.FC = () => {
  const f = useCurrentFrame();
  const p = tw(f, 24, 62, 50, 43, back);
  const eu = Math.round(p);
  const ele = 98 - eu;
  return (
    <Cena dur={D.cabo} titulo="Sua chance, à vista" legenda="A semana em cabo de guerra. Cada categoria com a sua." legendaEm={70}>
      <Card style={{ height: 450, padding: "30px 52px 0" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 34, fontWeight: 600, color: C.dim }}>Você</div>
            <Mono style={{ fontSize: 112, lineHeight: 1, color: C.a, letterSpacing: "-.04em" }}>{eu}%</Mono>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 34, fontWeight: 600, color: C.dim }}>Adversário</div>
            <Mono style={{ fontSize: 112, lineHeight: 1, color: C.b, letterSpacing: "-.04em" }}>{ele}%</Mono>
          </div>
        </div>
        <div style={{ position: "relative", width: W, height: 56, marginTop: 14 }}>
          <div style={{ position: "absolute", left: 0, top: 16, height: 24, width: (W * p) / 100 - 8, borderRadius: 12, background: C.a, boxShadow: "0 0 26px rgba(251,146,60,.4)" }} />
          <div style={{ position: "absolute", left: (W * p) / 100, top: 16, height: 24, width: W * 0.02, borderRadius: 6, background: "#475569" }} />
          <div style={{ position: "absolute", left: (W * (p + 2)) / 100 + 8, right: 0, top: 16, height: 24, borderRadius: 12, background: C.b, boxShadow: "0 0 26px rgba(96,165,250,.4)" }} />
          <div style={{ position: "absolute", left: W / 2 - 3, top: 0, width: 6, height: 56, borderRadius: 3, background: "#fff", opacity: tw(f, 10, 20) }} />
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 34 }}>
          {CATS.map(([nome, v], i) => {
            const em = 78 + i * 5;
            const cor = v >= 50 ? C.a : C.b;
            return (
              <div key={nome} style={{ flex: 1, textAlign: "center", opacity: tw(f, em, em + 8), translate: `0px ${tw(f, em, em + 16, 22, 0)}px` }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: C.dim, letterSpacing: ".02em" }}>{nome}</div>
                <div style={{ display: "flex", height: 10, gap: 4, margin: "10px 6px 8px" }}>
                  <div style={{ width: `${tw(f, em + 4, em + 24, 50, v)}%`, background: C.a, borderRadius: 5 }} />
                  <div style={{ flex: 1, background: C.b, borderRadius: 5 }} />
                </div>
                <Mono style={{ fontSize: 40, color: cor, letterSpacing: "-.04em" }}>{v}%</Mono>
              </div>
            );
          })}
        </div>
      </Card>
    </Cena>
  );
};
