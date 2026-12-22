import React from "react";
import { Easing, useCurrentFrame } from "remotion";
import { C, D, NUM, tw } from "../theme";
import { Card, Cena } from "../ui";

type J = [string, number, number, number];
const EU: J[] = [["Luka Doncic", 39, 6, 7], ["Donovan Mitchell", 18, 4, 7], ["Brandon Miller", 14, 5, 3], ["LeBron James", 21, 5, 9], ["Kel'el Ware", 12, 10, 2]];
const ELE: J[] = [["Stephon Castle", 25, 3, 6], ["Kelly Oubre Jr.", 11, 3, 0], ["Miles Bridges", 23, 4, 1], ["G. Antetokounmpo", 24, 9, 4], ["Zion Williamson", 8, 3, 0]];
const TROCA = 34;

const Bola: React.FC<{ cor: string; s: number }> = ({ cor, s }) => (
  <div style={{ flex: "none", width: s, height: s, borderRadius: "50%", background: `radial-gradient(circle at 50% 36%, rgba(255,255,255,.5) 0 22%, ${cor} 23% 100%)`, opacity: 0.9 }} />
);

const Figurinhas: React.FC<{ time: J[]; cor: string }> = ({ time, cor }) => (
  <div style={{ display: "flex", gap: 14 }}>
    {time.map(([n, pts]) => (
      <div key={n} style={{ flex: 1, height: 150, borderRadius: 16, background: C.panel2, borderTop: `5px solid ${cor}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <Bola cor={cor} s={50} />
        <div style={{ fontFamily: NUM, fontWeight: 700, fontSize: 44, lineHeight: 1 }}>{pts}</div>
      </div>
    ))}
  </div>
);

const Coluna: React.FC<{ nome: string; time: J[]; cor: string; f: number; em: number }> = ({ nome, time, cor, f, em }) => (
  <div style={{ flex: 1, minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "baseline", height: 44, opacity: tw(f, em, em + 10) }}>
      <div style={{ flex: 1, fontSize: 32, fontWeight: 700, color: cor, whiteSpace: "nowrap" }}>{nome}</div>
      {["PTS", "REB", "AST"].map((h) => (
        <div key={h} style={{ width: 66, textAlign: "right", fontSize: 22, fontWeight: 700, color: C.dim }}>{h}</div>
      ))}
    </div>
    {time.map(([n, a, b, c], i) => {
      const e = em + 4 + i * 4;
      return (
        <div key={n} style={{ display: "flex", alignItems: "center", height: 60, borderTop: `1.5px solid ${C.line}`, opacity: tw(f, e, e + 8), translate: `0px ${tw(f, e, e + 16, 20, 0)}px` }}>
          <Bola cor={cor} s={40} />
          <div style={{ flex: 1, minWidth: 0, marginLeft: 12, fontSize: 30, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n}</div>
          {[a, b, c].map((v, k) => (
            <div key={k} style={{ width: 66, textAlign: "right", fontFamily: NUM, fontWeight: 700, fontSize: 34, color: k === 0 ? C.tx : C.mut }}>{v}</div>
          ))}
        </div>
      );
    })}
  </div>
);

// Ao vivo: o botão troca de Figurinhas para Mesa e os cartões viram linhas, os dois elencos lado a lado.
export const Mesa: React.FC = () => {
  const f = useCurrentFrame();
  const s = tw(f, TROCA - 6, TROCA + 8, 0, 1, Easing.inOut(Easing.cubic));
  return (
    <Cena dur={D.mesa} titulo="Ao vivo em mesa" legenda="Os dois elencos lado a lado." legendaEm={50}>
      <Card style={{ height: 450, padding: "18px 30px 0", position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 30, fontWeight: 700, color: C.mut }}>
            <span style={{ width: 16, height: 16, borderRadius: "50%", background: C.good }} />
            Ao vivo
          </div>
          <div style={{ position: "relative", display: "flex", padding: 5, borderRadius: 999, background: "rgba(0,0,0,.35)", border: "1.5px solid rgba(255,255,255,.16)", fontSize: 30, fontWeight: 700 }}>
            <div style={{ position: "absolute", top: 5, bottom: 5, left: 5 + s * 200, width: 200 - s * 70, borderRadius: 999, background: "#eef2f8" }} />
            <div style={{ position: "relative", width: 200, textAlign: "center", lineHeight: "50px", color: s < 0.5 ? "#0a0f1c" : "#d6deea" }}>Figurinhas</div>
            <div style={{ position: "relative", width: 130, textAlign: "center", lineHeight: "50px", color: s < 0.5 ? "#d6deea" : "#0a0f1c" }}>Mesa</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 30, right: 30, top: 96, display: "flex", flexDirection: "column", gap: 16, opacity: tw(f, TROCA, TROCA + 8, 1, 0), scale: String(tw(f, TROCA, TROCA + 10, 1, 0.94)) }}>
          <Figurinhas time={EU} cor={C.a} />
          <Figurinhas time={ELE} cor={C.b} />
        </div>
        <div style={{ display: "flex", gap: 40, marginTop: 10 }}>
          <Coluna nome="Estreiters" time={EU} cor={C.a} f={f} em={TROCA + 1} />
          <Coluna nome="Bulls" time={ELE} cor={C.b} f={f} em={TROCA + 4} />
        </div>
      </Card>
    </Cena>
  );
};
