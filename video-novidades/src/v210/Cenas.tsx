import React from "react";
import { Easing, useCurrentFrame } from "remotion";
import { C, NUM, tw } from "../theme";
import { Card, Cena, Mono } from "../ui";

// Vídeo da versão 2.1.0 (Prancheta). Duração de cada cena, em quadros: com a abertura e o fecho (75 cada) soma 900.
export const D2 = { lateral: 150, aovivo: 165, mesa: 135, playoffs: 150, mais: 150 };

const io = Easing.inOut(Easing.cubic);
const lerp = (a: number, b: number, s: number) => a + (b - a) * s;
const ABAS = ["Home", "Ao vivo", "Liga", "Mercado", "Plano", "Análise"];

const Bloco: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <div style={{ position: "absolute", borderRadius: 14, background: C.panel2, border: `1.5px solid ${C.line}`, ...style }} />
);

// 1. Menu na lateral: as abas saem da barra de cima e descem pra uma coluna à esquerda; o conteúdo sobe e ganha altura.
export const Lateral: React.FC = () => {
  const f = useCurrentFrame();
  const s = tw(f, 46, 80, 0, 1, io);
  const topo = lerp(84, 18, s);
  const esq = lerp(18, 190, s);
  return (
    <Cena dur={D2.lateral} titulo="Menu na lateral" legenda="As abas foram pra esquerda. A tela ganhou altura." legendaEm={84}>
      <Card style={{ height: 450, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 172, background: "rgba(255,255,255,.05)", borderRight: `1.5px solid ${C.line}`, opacity: s }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 68, background: "rgba(255,255,255,.05)", borderBottom: `1.5px solid ${C.line}`, opacity: 1 - s }} />
        {ABAS.map((a, i) => {
          const on = i === 1;
          return (
            <div
              key={a}
              style={{
                position: "absolute",
                left: lerp(150 + i * 166, 16, s),
                top: lerp(12, 22 + i * 68, s),
                width: lerp(154, 140, s),
                height: lerp(44, 56, s),
                borderRadius: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 26,
                fontWeight: 700,
                color: on ? "#0a0f1c" : C.mut,
                background: on ? "#eef2f8" : "transparent",
              }}
            >
              {a}
            </div>
          );
        })}
        <Bloco style={{ left: esq, right: 18, top: topo, height: 96 }} />
        {[0, 1, 2].map((i) => (
          <Bloco key={i} style={{ left: `calc(${esq}px + ${i} * ((100% - ${esq + 18}px) / 3 + 0px))`, width: `calc((100% - ${esq + 18}px) / 3 - 12px)`, top: topo + 112, bottom: 18 }} />
        ))}
      </Card>
    </Cena>
  );
};

const Fig: React.FC<{ cor: string; h: number; pts: number }> = ({ cor, h, pts }) => (
  <div style={{ flex: 1, height: h, borderRadius: 14, background: C.panel2, borderTop: `5px solid ${cor}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
    <div style={{ width: h * 0.34, height: h * 0.34, borderRadius: "50%", background: `radial-gradient(circle at 50% 36%, rgba(255,255,255,.5) 0 22%, ${cor} 23% 100%)`, opacity: 0.9 }} />
    <div style={{ fontFamily: NUM, fontWeight: 700, fontSize: h * 0.26, lineHeight: 1 }}>{pts}</div>
  </div>
);

// 2. Ao vivo: a linha dos jogos e dos dias desce pro canto de baixo, as figurinhas crescem e Outros confrontos recolhe.
export const AoVivo: React.FC = () => {
  const f = useCurrentFrame();
  const s = tw(f, 40, 70, 0, 1, io); // a linha de cima vai pro canto
  const r = tw(f, 96, 120, 0, 1, io); // Outros confrontos recolhe
  const figH = lerp(150, 186, s);
  return (
    <Cena dur={D2.aovivo} titulo="Ao vivo com mais espaço" legenda="Cada bloco recolhe. As figurinhas crescem." legendaEm={74}>
      <Card style={{ height: 450, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 18, top: 18, width: 250, fontSize: 22, fontWeight: 700, color: C.mut }}>
          Outros confrontos <span style={{ display: "inline-block", rotate: `${lerp(90, 0, r)}deg`, color: C.dim }}>›</span>
        </div>
        {[0, 1, 2].map((i) => (
          <Bloco key={i} style={{ left: 18, width: 250, top: 54 + i * 60 * (1 - r), height: 50 * (1 - r), opacity: 1 - r }} />
        ))}
        <Bloco style={{ left: 18, width: 250, top: lerp(238, 58, r), bottom: lerp(18, 150, s) }} />
        <div style={{ position: "absolute", left: 30, top: lerp(250, 70, r), fontSize: 20, fontWeight: 700, color: C.dim }}>Eventos</div>
        {/* a linha dos jogos e dos dias: em cima das figurinhas e, depois, no canto de baixo */}
        <div style={{ position: "absolute", left: lerp(286, 18, s), top: lerp(18, 314, s), width: lerp(856, 250, s), height: lerp(46, 118, s), borderRadius: 14, background: "rgba(96,165,250,.16)", border: "1.5px solid rgba(96,165,250,.5)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, color: C.b }}>
          Jogos e dias
        </div>
        <div style={{ position: "absolute", left: 286, right: 18, top: lerp(80, 18, s), display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", gap: 12 }}>
            {[39, 18, 14, 21, 12, 9].map((p, i) => (
              <Fig key={i} cor={C.a} h={figH} pts={p} />
            ))}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            {[25, 11, 23, 24, 8, 16].map((p, i) => (
              <Fig key={i} cor={C.b} h={figH} pts={p} />
            ))}
          </div>
        </div>
      </Card>
    </Cena>
  );
};

const CATS: [string, string][] = [["PTS", "31"], ["REB", "7"], ["AST", "9"], ["STL", "2"], ["BLK", "0"], ["3PM", "5"], ["TO", "4"], ["FG", "11/19"], ["FT", "4/5"]];

// 3. Mesa no celular: um cartão por jogador, e cada número com a sigla em cima.
export const MesaCel: React.FC = () => {
  const f = useCurrentFrame();
  const caixa = (c: [string, string], i: number, w: string) => {
    const e = 26 + i * 5;
    return (
      <div key={c[0]} style={{ width: w, height: 116, borderRadius: 18, background: "rgba(255,255,255,.07)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, opacity: tw(f, e, e + 8), scale: String(tw(f, e, e + 14, 0.8, 1)) }}>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: ".06em", color: C.dim }}>{c[0]}</div>
        <Mono style={{ fontSize: c[1].length > 3 ? 38 : 50, lineHeight: 1 }}>{c[1]}</Mono>
      </div>
    );
  };
  return (
    <Cena dur={D2.mesa} titulo="Mesa nova no celular" legenda="Um cartão por jogador. A sigla em cada número." legendaEm={74}>
      <Card style={{ height: 450, width: 860, margin: "0 auto", padding: "26px 30px", border: `2px solid ${C.good}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, opacity: tw(f, 8, 20) }}>
          <div style={{ width: 96, height: 96, borderRadius: "50%", border: `4px solid ${C.good}`, background: `radial-gradient(circle at 50% 36%, rgba(255,255,255,.5) 0 22%, ${C.a} 23% 100%)` }} />
          <div>
            <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: "-.02em", lineHeight: 1.05 }}>Luka Doncic</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8, fontSize: 26, fontWeight: 700, color: C.mut }}>
              PG
              <span style={{ padding: "3px 12px", borderRadius: 10, background: "rgba(74,222,128,.16)", color: C.good }}>● 3Q 4:12</span>
              <span style={{ padding: "3px 12px", borderRadius: 10, background: "rgba(251,146,60,.18)", color: C.a }}>🔥 +24%</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>{CATS.slice(0, 5).map((c, i) => caixa(c, i, "calc((100% - 40px) / 5)"))}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>{CATS.slice(5).map((c, i) => caixa(c, i + 5, "calc((100% - 30px) / 4)"))}</div>
      </Card>
    </Cena>
  );
};

// 4. Seus playoffs: a chance de entrar e de levar o título, e a chance de passar em cada fase.
export const Playoffs: React.FC = () => {
  const f = useCurrentFrame();
  const fase = (nome: string, quando: string, adv: string, pct: number, em: number) => (
    <Card style={{ flex: 1, padding: "20px 26px", opacity: tw(f, em, em + 12), translate: `0px ${tw(f, em, em + 22, 40, 0)}px` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-.02em" }}>{nome}</div>
        <Mono style={{ fontSize: 60, lineHeight: 1 }}>{Math.round(tw(f, em + 6, em + 34, 0, pct))}%</Mono>
      </div>
      <div style={{ fontSize: 26, fontWeight: 600, color: C.dim, marginTop: 2 }}>{quando}</div>
      <div style={{ fontSize: 30, fontWeight: 600, color: C.mut, marginTop: 14, whiteSpace: "nowrap" }}>mais provável: {adv}</div>
    </Card>
  );
  return (
    <Cena dur={D2.playoffs} titulo="Seus playoffs" legenda="Sua chance, fase a fase, e o que fazer." legendaEm={84}>
      <div style={{ display: "flex", gap: 22 }}>
        <Card style={{ flex: 1, padding: "22px 30px", display: "flex", alignItems: "center", gap: 24 }}>
          <Mono style={{ fontSize: 130, lineHeight: 1, color: C.a, letterSpacing: "-.05em" }}>{Math.round(tw(f, 10, 44, 0, 71))}%</Mono>
          <div style={{ fontSize: 34, fontWeight: 600, color: C.mut, lineHeight: 1.15 }}>de entrar nos playoffs</div>
        </Card>
        <Card style={{ flex: 1, padding: "22px 30px", display: "flex", alignItems: "center", gap: 24, opacity: tw(f, 18, 30) }}>
          <Mono style={{ fontSize: 130, lineHeight: 1, color: C.b, letterSpacing: "-.05em" }}>{Math.round(tw(f, 22, 54, 0, 18))}%</Mono>
          <div style={{ fontSize: 34, fontWeight: 600, color: C.mut, lineHeight: 1.15 }}>de levar o título</div>
        </Card>
      </div>
      <div style={{ display: "flex", gap: 22, marginTop: 22 }}>
        {fase("Semi", "8 a 21/3", "Harlem Fox Trotters", 51, 52)}
        {fase("Final", "22/3 a 4/4", "Bola8 Team", 50, 64)}
      </div>
    </Cena>
  );
};

const Mini: React.FC<{ em: number; nome: string; sub: string; children: React.ReactNode }> = ({ em, nome, sub, children }) => {
  const f = useCurrentFrame();
  return (
    <Card style={{ flex: 1, height: 450, padding: "30px 30px 0", opacity: tw(f, em, em + 12), translate: `0px ${tw(f, em, em + 22, 50, 0)}px` }}>
      <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: "-.025em", lineHeight: 1.05, whiteSpace: "nowrap" }}>{nome}</div>
      <div style={{ height: 210, display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</div>
      <div style={{ fontSize: 34, fontWeight: 600, color: C.mut, lineHeight: 1.15 }}>{sub}</div>
    </Card>
  );
};

// 5. E tem mais: menos avisos ao abrir, fichas refeitas e a Análise ocupando o cartão.
export const Mais2: React.FC = () => {
  const f = useCurrentFrame();
  const avisos = Math.round(tw(f, 16, 46, 5, 1));
  return (
    <Cena dur={D2.mais} titulo="E tem mais">
      <div style={{ display: "flex", gap: 22 }}>
        <Mini em={8} nome="Menos avisos" sub="Ao abrir, só o que pede ação no dia.">
          <Mono style={{ fontSize: 150, lineHeight: 1, color: avisos > 1 ? C.bad : C.good, letterSpacing: "-.05em" }}>{avisos}</Mono>
        </Mini>
        <Mini em={44} nome="Fichas refeitas" sub="Jogador e time, com as 9 categorias.">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} style={{ width: "calc((100% - 16px) / 3)", height: 56, borderRadius: 12, background: "rgba(255,255,255,.09)", opacity: tw(f, 52 + i * 3, 60 + i * 3) }} />
            ))}
          </div>
        </Mini>
        <Mini em={80} nome="Análise cheia" sub="Forças e Régua usam o cartão inteiro.">
          {[0.62, 0.9, 0.34].map((p, i) => (
            <div key={i} style={{ position: "relative", height: 16, borderRadius: 8, margin: "16px 0", background: "linear-gradient(90deg, rgba(248,113,113,.35), rgba(255,255,255,.08), rgba(74,222,128,.35))" }}>
              <div style={{ position: "absolute", top: -10, left: `calc(${tw(f, 90 + i * 6, 116 + i * 6, 0.1, p) * 100}% - 18px)`, width: 36, height: 36, borderRadius: "50%", background: C.a, boxShadow: "0 0 0 6px rgba(251,146,60,.25)" }} />
            </div>
          ))}
        </Mini>
      </div>
    </Cena>
  );
};
