import React from "react";
import { useCurrentFrame } from "remotion";
import { C, D, back, tw } from "../theme";
import { Card, Cena, Mono } from "../ui";

// Chance recalibrada: o que o número promete é o que acontece. 70% vira 7 bolas acesas em 10.
export const Honestas: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Cena dur={D.honestas} titulo="Chances mais honestas" legenda="Conferidas com as semanas já jogadas.">
      <Card style={{ height: 450, display: "flex", alignItems: "center", padding: "0 56px", gap: 50 }}>
        <div style={{ flex: "none", width: 380 }}>
          <div style={{ fontSize: 38, fontWeight: 600, color: C.dim }}>Quando diz</div>
          <Mono style={{ fontSize: 190, lineHeight: 1, color: C.a, letterSpacing: "-.04em", display: "block" }}>70%</Mono>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 38, fontWeight: 600, color: C.dim, marginBottom: 22, opacity: tw(f, 22, 34) }}>ganha 7 em cada 10</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 104px)", gap: 22 }}>
            {Array.from({ length: 10 }, (_, i) => {
              const em = 26 + i * 5;
              const acesa = i < 7;
              return (
                <div
                  key={i}
                  style={{
                    width: 104,
                    height: 104,
                    borderRadius: "50%",
                    background: acesa ? C.a : "transparent",
                    border: acesa ? "none" : `5px solid rgba(255,255,255,.22)`,
                    boxShadow: acesa ? "0 0 34px rgba(251,146,60,.45)" : "none",
                    opacity: tw(f, em, em + 6),
                    scale: String(tw(f, em, em + 14, 0.4, 1, back)),
                  }}
                />
              );
            })}
          </div>
        </div>
      </Card>
    </Cena>
  );
};
