import React from "react";
import { Easing, useCurrentFrame } from "remotion";
import { C, back, tw } from "../theme";
import { Card, Cena, Mono } from "../ui";

// Vídeo da versão 2.7.0 (Jogada ensaiada). Duração de cada cena, em quadros: com a abertura e o fecho (75 cada) soma 900.
export const D3 = { visoes: 150, jogada: 105, cem: 90, mercado: 105, janela: 135, mais: 165 };

const io = Easing.inOut(Easing.cubic);
const lerp = (a: number, b: number, s: number) => a + (b - a) * s;
const CLARO = "#eef2f8";
const ESCURO = "#0a0f1c";

const Av: React.FC<{ size: number; cor: string; style?: React.CSSProperties }> = ({ size, cor, style }) => (
  <div style={{ width: size, height: size, flex: "none", borderRadius: "50%", background: `radial-gradient(circle at 50% 36%, rgba(255,255,255,.5) 0 22%, ${cor} 23% 100%)`, ...style }} />
);

const DIAS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
const NOMES = ["Doncic", "Edwards", "Banchero", "Sengun", "Maxey", "Reid"];
const VAGAS = ["PG", "SG", "SF", "PF", "C", "UTIL"];
// 0 não joga, 1 titular, 2 banco com jogo
const GRADE = [
  [1, 0, 1, 1, 0, 1, 0],
  [1, 1, 0, 1, 0, 1, 1],
  [0, 1, 1, 0, 1, 0, 1],
  [1, 0, 1, 0, 1, 1, 0],
  [0, 1, 0, 1, 1, 0, 1],
  [2, 0, 1, 2, 0, 1, 0],
];

const Celula: React.FC<{ v: number; vaga: string }> = ({ v, vaga }) => {
  if (!v) return <div style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(255,255,255,.16)" }} />;
  const tit = v === 1;
  return (
    <div
      style={{
        width: 98,
        height: 36,
        borderRadius: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 20,
        fontWeight: 700,
        color: tit ? C.a : C.dim,
        background: tit ? "rgba(251,146,60,.18)" : "transparent",
        border: tit ? "1.5px solid rgba(251,146,60,.55)" : "1.5px dashed rgba(255,255,255,.3)",
      }}
    >
      {tit ? vaga : "banco"}
    </div>
  );
};

// Grade: um jogador por linha e um dia por coluna. No quadro 32, um "banco" vira titular, como no clique.
const Grade: React.FC<{ f: number }> = ({ f }) => (
  <div>
    <div style={{ display: "flex", height: 28, alignItems: "center" }}>
      <div style={{ width: 200 }} />
      {DIAS.map((d) => (
        <div key={d} style={{ flex: 1, textAlign: "center", fontSize: 20, fontWeight: 700, letterSpacing: ".06em", color: C.dim }}>
          {d}
        </div>
      ))}
    </div>
    {GRADE.map((linha, r) => (
      <div key={r} style={{ display: "flex", height: 51, alignItems: "center", borderTop: `1.5px solid ${C.line}` }}>
        <div style={{ width: 200, display: "flex", alignItems: "center", gap: 12 }}>
          <Av size={34} cor={r % 2 ? C.b : C.a} />
          <span style={{ fontSize: 24, fontWeight: 600 }}>{NOMES[r]}</span>
        </div>
        {linha.map((v, c) => {
          const e = 6 + c * 3 + r * 2;
          const clique = r === 5 && c === 0;
          return (
            <div key={c} style={{ flex: 1, display: "flex", justifyContent: "center", opacity: tw(f, e, e + 8), scale: clique ? String(tw(f, 32, 44, 1.22, 1, back)) : undefined }}>
              <Celula v={clique && f >= 32 ? 1 : v} vaga={VAGAS[r]} />
            </div>
          );
        })}
      </div>
    ))}
  </div>
);

const JOGOS = ["DAL × LAL · 21h", "MIN × DEN · 22h", "ORL × BOS · 20h30", "HOU × PHX · 23h"];
const FORTES = [["PTS", "AST", "3PM"], ["PTS", "3PM", "STL"], ["PTS", "REB", "AST"], ["REB", "AST", "BLK"]];
const VAGAS_DIA = [0.6, 0.8, 1, 0.6, 0.8, 1, 0.4];

// Dia: as fichas dos 7 dias em cima e a escalação do dia em linhas grandes.
const Dia: React.FC<{ f: number }> = ({ f }) => (
  <div>
    <div style={{ display: "flex", gap: 8 }}>
      {DIAS.map((d, i) => {
        const on = i === 2;
        return (
          <div key={d} style={{ flex: 1, height: 64, borderRadius: 14, background: on ? CLARO : C.panel2, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: ".04em", color: on ? ESCURO : C.mut, lineHeight: 1 }}>{d}</div>
            <div style={{ width: "64%", height: 6, borderRadius: 3, background: on ? "rgba(10,15,28,.16)" : "rgba(255,255,255,.14)" }}>
              <div style={{ width: `${VAGAS_DIA[i] * 100}%`, height: 6, borderRadius: 3, background: C.a }} />
            </div>
          </div>
        );
      })}
    </div>
    {JOGOS.map((j, i) => {
      const e = 50 + i * 4;
      return (
        <div key={j} style={{ height: 58, marginTop: 9, borderRadius: 14, background: C.panel, border: `1.5px solid ${C.line}`, padding: "0 18px", display: "flex", alignItems: "center", gap: 16, opacity: tw(f, e, e + 8), translate: `0px ${tw(f, e, e + 14, 14, 0)}px` }}>
          <Mono style={{ width: 64, fontSize: 22, color: C.a }}>{VAGAS[i]}</Mono>
          <Av size={40} cor={i % 2 ? C.b : C.a} />
          <div style={{ width: 210, fontSize: 28, fontWeight: 600 }}>{NOMES[i]}</div>
          <div style={{ flex: 1, fontSize: 24, fontWeight: 600, color: C.mut }}>{j}</div>
          {FORTES[i].map((c) => (
            <Mono key={c} style={{ fontSize: 20, padding: "4px 10px", borderRadius: 8, background: "rgba(74,222,128,.14)", color: C.good }}>
              {c}
            </Mono>
          ))}
        </div>
      );
    })}
  </div>
);

const TW = 1110;
const TH = 236;
const tx = (x: number) => 16 + x * (TW - 96);
const ty = (p: number) => 220 - ((p - 44) / 24) * 196;
const PASSADO: [number, number][] = [[0, 50], [0.13, 50], [0.13, 54], [0.27, 54], [0.27, 49], [0.4, 49], [0.4, 57], [0.46, 57]];
const FUTURO: [number, number][] = [[0.46, 57], [0.6, 57], [0.6, 60], [0.76, 60], [0.76, 62], [0.9, 62], [0.9, 64], [1, 64]];
const caminho = (ps: [number, number][]) => ps.map(([x, p], i) => `${i ? "L" : "M"}${tx(x).toFixed(1)} ${ty(p).toFixed(1)}`).join(" ");
const DIA_PCT = [50, 54, 49, 57, 60, 62, 64];

// Trilha: a chance da semana em degraus, o que já foi em laranja e o plano até domingo em azul.
const Trilha: React.FC<{ f: number }> = ({ f }) => {
  const p = tw(f, 106, 136, 0, 1, Easing.out(Easing.cubic));
  return (
    <div>
      <div style={{ position: "relative", height: TH }}>
        <svg width={TW} height={TH} style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <clipPath id="trilha270">
              <rect x={0} y={0} width={p * TW} height={TH} />
            </clipPath>
          </defs>
          <line x1={16} x2={TW - 80} y1={ty(50)} y2={ty(50)} stroke="rgba(255,255,255,.16)" strokeWidth={2} strokeDasharray="4 8" />
          <g clipPath="url(#trilha270)">
            <line x1={tx(0.46)} x2={tx(0.46)} y1={10} y2={TH - 6} stroke="rgba(255,255,255,.28)" strokeWidth={2} />
            <path d={caminho(PASSADO)} fill="none" stroke={C.a} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
            <path d={caminho(FUTURO)} fill="none" stroke={C.b} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="2 12" />
            {[[0.6, 60], [0.76, 62], [0.9, 64]].map(([x, v]) => (
              <circle key={x} cx={tx(x)} cy={ty(v)} r={10} fill={C.b} stroke={C.bg} strokeWidth={4} />
            ))}
          </g>
        </svg>
        <div style={{ position: "absolute", left: tx(0.46) + 10, top: TH - 34, fontSize: 20, fontWeight: 700, color: C.dim, opacity: tw(f, 118, 126) }}>hoje</div>
        <Mono style={{ position: "absolute", right: 0, top: ty(64) - 26, fontSize: 44, lineHeight: 1, color: C.b, opacity: tw(f, 132, 140) }}>64%</Mono>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        {DIAS.map((d, i) => (
          <div key={d} style={{ flex: 1, height: 84, borderRadius: 14, background: C.panel2, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: ".04em", color: C.dim, lineHeight: 1 }}>{d}</div>
            <Mono style={{ fontSize: 30, lineHeight: 1, color: i > 3 ? C.b : C.tx }}>{DIA_PCT[i]}%</Mono>
          </div>
        ))}
      </div>
    </div>
  );
};

// 1. Planejamento em três visões: o seletor anda de Grade pra Dia e pra Trilha, e o cartão troca junto.
export const Visoes: React.FC = () => {
  const f = useCurrentFrame();
  const sel = tw(f, 46, 58, 0, 1, io) + tw(f, 92, 104, 0, 1, io);
  const camada = (op: number): React.CSSProperties => ({ position: "absolute", left: 22, right: 22, top: 86, opacity: op });
  return (
    <Cena dur={D3.visoes} titulo="Planejamento em três visões" legenda="Grade, Dia ou Trilha. Você escolhe." legendaEm={30}>
      <Card style={{ height: 450, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 24, top: 24, fontSize: 30, fontWeight: 700, letterSpacing: "-.02em" }}>Esta semana</div>
        <div style={{ position: "absolute", right: 22, top: 16, width: 422, height: 52, borderRadius: 16, background: C.panel2, border: `1.5px solid ${C.line}` }}>
          <div style={{ position: "absolute", left: 3 + sel * 138, top: 3, width: 138, height: 43, borderRadius: 12, background: CLARO }} />
          <div style={{ position: "absolute", inset: 0, display: "flex", padding: "0 3px" }}>
            {["Grade", "Dia", "Trilha"].map((n, i) => (
              <div key={n} style={{ width: 138, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700, color: Math.round(sel) === i ? ESCURO : C.mut }}>
                {n}
              </div>
            ))}
          </div>
        </div>
        <div style={camada(1 - tw(f, 46, 56, 0, 1, Easing.linear))}>
          <Grade f={f} />
        </div>
        <div style={camada(tw(f, 46, 56, 0, 1, Easing.linear) * (1 - tw(f, 92, 102, 0, 1, Easing.linear)))}>
          <Dia f={f} />
        </div>
        <div style={camada(tw(f, 92, 102, 0, 1, Easing.linear))}>
          <Trilha f={f} />
        </div>
      </Card>
    </Cena>
  );
};

const Selo: React.FC<{ cor: string; fundo: string; children: React.ReactNode }> = ({ cor, fundo, children }) => (
  <div style={{ width: 96, flex: "none", textAlign: "center", fontSize: 22, fontWeight: 700, padding: "5px 0", borderRadius: 10, color: cor, background: fundo }}>{children}</div>
);

// 2. Próxima jogada na Home: a faixa embaixo da chance, com quem entra, quem sai e quanto o plano inteiro rende.
export const Jogada: React.FC = () => {
  const f = useCurrentFrame();
  const pts = tw(f, 46, 72, 0, 3.2);
  const linha = (em: number): React.CSSProperties => ({ display: "flex", alignItems: "center", gap: 16, marginTop: 10, opacity: tw(f, em, em + 10), translate: `${tw(f, em, em + 16, -18, 0)}px 0px` });
  return (
    <Cena dur={D3.jogada} titulo="Próxima jogada na Home" legenda="Quem entra, quem sai e quanto a chance sobe." legendaEm={50}>
      <Card style={{ height: 450, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 34, top: 30, display: "flex", alignItems: "center", gap: 34 }}>
          <Mono style={{ fontSize: 150, lineHeight: 1, color: C.a, letterSpacing: "-.05em" }}>58%</Mono>
          <div>
            <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: "-.02em" }}>chance de vencer a semana</div>
            <div style={{ fontSize: 28, fontWeight: 600, color: C.dim, marginTop: 8 }}>Estreiters 5 × 4 Bulls</div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 28,
            right: 28,
            bottom: 26,
            height: 200,
            borderRadius: 22,
            background: "linear-gradient(90deg, rgba(251,146,60,.32), rgba(251,146,60,.1))",
            border: "1.5px solid rgba(251,146,60,.6)",
            padding: "0 30px",
            display: "flex",
            alignItems: "center",
            gap: 30,
            opacity: tw(f, 16, 28),
            translate: `0px ${tw(f, 16, 36, 50, 0)}px`,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: ".08em", color: C.a }}>PRÓXIMA JOGADA · HOJE</div>
            <div style={linha(28)}>
              <Selo cor={C.good} fundo="rgba(74,222,128,.18)">entra</Selo>
              <Av size={44} cor={C.b} />
              <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-.02em" }}>Naz Reid</div>
            </div>
            <div style={linha(38)}>
              <Selo cor={C.bad} fundo="rgba(248,113,113,.18)">sai</Selo>
              <Av size={44} cor={C.a} />
              <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: "-.02em", color: C.mut }}>Jalen Suggs</div>
            </div>
          </div>
          <div style={{ textAlign: "right", opacity: tw(f, 44, 54) }}>
            <Mono style={{ fontSize: 60, lineHeight: 1, color: C.good, letterSpacing: "-.03em" }}>+{pts.toFixed(1)} pts</Mono>
            <div style={{ fontSize: 24, fontWeight: 600, color: C.mut, marginTop: 8 }}>com o plano inteiro</div>
          </div>
          <div style={{ padding: "16px 26px", borderRadius: 16, background: CLARO, color: ESCURO, fontSize: 28, fontWeight: 700, whiteSpace: "nowrap", opacity: tw(f, 60, 70), scale: String(1 + 0.07 * Math.sin(Math.PI * tw(f, 78, 92, 0, 1, Easing.linear))) }}>
            Ver plano ›
          </div>
        </div>
      </Card>
    </Cena>
  );
};

// 3. Streaming olha 100 livres: o contador sai de 6, as bolinhas acendem e a melhor fica verde.
export const Cem: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(tw(f, 20, 56, 6, 100, io));
  const melhor = 63;
  return (
    <Cena dur={D3.cem} titulo="Streaming olha 100 livres" legenda="Dois planos montados. Fica o de maior chance." legendaEm={40}>
      <Card style={{ height: 450, display: "flex", alignItems: "center", padding: "0 60px", gap: 50 }}>
        <div style={{ flex: 1 }}>
          <Mono style={{ fontSize: 220, lineHeight: 1, color: C.a, letterSpacing: "-.05em", display: "block" }}>{n}</Mono>
          <div style={{ fontSize: 40, fontWeight: 600, color: C.mut, marginTop: 10 }}>livres testados a cada dia</div>
          <div style={{ fontSize: 28, fontWeight: 600, color: C.dim, marginTop: 6 }}>antes eram 6</div>
        </div>
        <div style={{ width: 361, display: "flex", flexWrap: "wrap", gap: 9 }}>
          {Array.from({ length: 100 }, (_, i) => {
            const ok = i === melhor && f >= 60;
            return (
              <div
                key={i}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background: ok ? C.good : i < n ? (i < 6 ? C.a : C.b) : "rgba(255,255,255,.09)",
                  boxShadow: ok ? "0 0 0 7px rgba(74,222,128,.28)" : undefined,
                  scale: ok ? String(tw(f, 60, 76, 1.9, 1.3, back)) : undefined,
                }}
              />
            );
          })}
        </div>
      </Card>
    </Cena>
  );
};

const G_LIVRE = ["3.9", "3.4", "3.0", "2.7", "2.3", "2.0", "1.7", "1.4", "1.2", "0.9"];
const G_TROCA = ["4.8", "4.1", "3.6", "3.2", "2.9", "2.5", "2.2", "1.8", "1.5", "1.1"];
const LARG = [150, 118, 136, 104, 142, 124, 110, 146, 100, 128];

// 4. Mercado na tela inteira: o cartão abre até as bordas e cada lista vai de 5 pra 10.
export const MercadoCheio: React.FC = () => {
  const f = useCurrentFrame();
  const s = tw(f, 30, 56, 0, 1, io);
  const n = f >= 46 ? 10 : 5;
  const coluna = (titulo: string, troca: boolean) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 44, padding: "0 4px" }}>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-.02em" }}>{titulo}</div>
        <Mono style={{ fontSize: 30, lineHeight: 1, padding: "4px 14px", borderRadius: 10, color: n === 10 ? C.good : C.mut, background: n === 10 ? "rgba(74,222,128,.16)" : C.panel2, scale: f < 46 ? undefined : String(tw(f, 46, 60, 1.4, 1, back)) }}>{n}</Mono>
      </div>
      {(troca ? G_TROCA : G_LIVRE).map((g, i) => {
        const e = i < 5 ? 6 + i * 4 : 48 + (i - 5) * 5;
        return (
          <div key={i} style={{ height: 31, marginTop: 5, borderRadius: 10, background: C.panel2, display: "flex", alignItems: "center", gap: 10, padding: "0 12px", opacity: tw(f, e, e + 8), translate: `0px ${tw(f, e, e + 14, 12, 0)}px` }}>
            <Mono style={{ width: 26, fontSize: 18, color: C.dim }}>{i + 1}</Mono>
            <Av size={20} cor={C.a} />
            {troca ? <Av size={20} cor={C.b} style={{ marginLeft: -6 }} /> : null}
            <div style={{ width: LARG[(i + (troca ? 3 : 0)) % 10], height: 10, borderRadius: 5, background: "rgba(255,255,255,.22)" }} />
            <div style={{ flex: 1 }} />
            <Mono style={{ fontSize: 18, color: C.good }}>+{g}</Mono>
          </div>
        );
      })}
    </div>
  );
  return (
    <Cena dur={D3.mercado} titulo="Mercado na tela inteira" legenda="Até 10 livres e 10 trocas, lado a lado." legendaEm={58}>
      <Card style={{ height: 450, width: lerp(720, 1160, s), margin: "0 auto", padding: "14px 22px", display: "flex", gap: 26 }}>
        {coluna("Livres", false)}
        {coluna("Trocas", true)}
      </Card>
    </Cena>
  );
};

const Carta: React.FC<{ rotulo: string; nome: string; sub: string; cor: string }> = ({ rotulo, nome, sub, cor }) => (
  <div style={{ flex: 1, height: 150, borderRadius: 20, padding: "16px 22px", background: C.panel, border: `2px solid ${cor}` }}>
    <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: ".1em", color: cor }}>{rotulo}</div>
    <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 12 }}>
      <Av size={68} cor={cor} />
      <div>
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-.02em", lineHeight: 1.05, whiteSpace: "nowrap" }}>{nome}</div>
        <div style={{ fontSize: 22, fontWeight: 600, color: C.dim, marginTop: 4 }}>{sub}</div>
      </div>
    </div>
  </div>
);

// 5. A troca abre numa janela: o clique numa sugestão abre as duas cartas e o ganho de cada lado.
export const Janela: React.FC = () => {
  const f = useCurrentFrame();
  const op = tw(f, 32, 42);
  const cx = tw(f, 4, 22, 930, 640, io);
  const cy = tw(f, 4, 22, 400, 118, io);
  const ganho = (rotulo: string, cor: string, frac: number, v: string, em: number) => (
    <div style={{ display: "flex", alignItems: "center", gap: 18, height: 52 }}>
      <div style={{ width: 170, fontSize: 28, fontWeight: 600, color: C.mut }}>{rotulo}</div>
      <div style={{ flex: 1, height: 18, borderRadius: 9, background: "rgba(255,255,255,.08)" }}>
        <div style={{ width: `${tw(f, em, em + 24, 0, frac) * 100}%`, height: 18, borderRadius: 9, background: cor }} />
      </div>
      <Mono style={{ width: 170, textAlign: "right", fontSize: 32, lineHeight: 1, color: cor, opacity: tw(f, em + 8, em + 18) }}>{v}</Mono>
    </div>
  );
  return (
    <Cena dur={D3.janela} titulo="A troca abre numa janela" legenda="E só entram trocas boas pros dois lados." legendaEm={76}>
      <div style={{ position: "relative", height: 450 }}>
        <Card style={{ height: 450, padding: "16px 22px", opacity: lerp(1, 0.3, op) }}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const on = i === 1 && f >= 14;
            return (
              <div key={i} style={{ height: 58, marginTop: i ? 10 : 0, borderRadius: 14, background: on ? "rgba(251,146,60,.14)" : C.panel2, border: `1.5px solid ${on ? "rgba(251,146,60,.7)" : "transparent"}`, display: "flex", alignItems: "center", gap: 14, padding: "0 18px" }}>
                <Mono style={{ width: 30, fontSize: 24, color: C.dim }}>{i + 1}</Mono>
                <Av size={36} cor={C.a} />
                <Av size={36} cor={C.b} style={{ marginLeft: -10 }} />
                <div style={{ width: LARG[i] * 1.6, height: 14, borderRadius: 7, background: "rgba(255,255,255,.22)" }} />
                <div style={{ flex: 1 }} />
                <Mono style={{ fontSize: 26, color: C.good }}>+{G_TROCA[i]}</Mono>
              </div>
            );
          })}
        </Card>
        <div style={{ position: "absolute", left: cx - 20, top: cy - 20, width: 40, height: 40, borderRadius: "50%", border: `4px solid ${CLARO}`, background: "rgba(238,242,248,.25)", opacity: tw(f, 2, 8) * (1 - tw(f, 30, 36)), scale: String(1 - 0.3 * Math.sin(Math.PI * tw(f, 22, 30, 0, 1, Easing.linear))) }} />
        <Card style={{ position: "absolute", left: 140, right: 140, top: 12, height: 426, padding: "24px 30px", background: "rgba(17,25,45,.98)", border: "1.5px solid rgba(255,255,255,.2)", opacity: op, scale: String(tw(f, 32, 50, 0.86, 1, back)) }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 48 }}>
            <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-.02em" }}>Montar a troca</div>
            <div style={{ fontSize: 24, fontWeight: 700, padding: "7px 18px", borderRadius: 12, color: C.good, background: "rgba(74,222,128,.16)", opacity: tw(f, 98, 108), scale: String(tw(f, 98, 114, 0.8, 1, back)) }}>Boa chance de aceitarem</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 18 }}>
            <Carta rotulo="SAI" nome="Jalen Suggs" sub="PG · ORL" cor={C.a} />
            <div style={{ fontSize: 44, fontWeight: 700, color: C.dim }}>⇄</div>
            <Carta rotulo="CHEGA" nome="Naz Reid" sub="C · MIN" cor={C.b} />
          </div>
          <div style={{ marginTop: 22 }}>
            {ganho("Você", C.a, 1, "+4.8 pts", 62)}
            {ganho("Outro time", C.b, 0.65, "+3.1 pts", 72)}
          </div>
        </Card>
      </div>
    </Cena>
  );
};

const Mini: React.FC<{ em: number; nome: string; sub: string; children: React.ReactNode }> = ({ em, nome, sub, children }) => {
  const f = useCurrentFrame();
  return (
    <Card style={{ flex: 1, minWidth: 0, height: 450, padding: "30px 30px 0", opacity: tw(f, em, em + 12), translate: `0px ${tw(f, em, em + 22, 50, 0)}px` }}>
      <div style={{ fontSize: 35, fontWeight: 700, letterSpacing: "-.025em", lineHeight: 1.05, whiteSpace: "nowrap" }}>{nome}</div>
      <div style={{ height: 210, display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</div>
      <div style={{ fontSize: 34, fontWeight: 600, color: C.mut, lineHeight: 1.15 }}>{sub}</div>
    </Card>
  );
};

const CATS9 = ["PTS", "REB", "AST", "STL", "BLK", "3PM", "FG%", "FT%", "TO"];
const TABELA: [number, string, string, string][] = [[150, "7-2", "96%", C.good], [124, "6-3", "88%", C.good], [138, "5-4", "71%", C.good], [112, "4-5", "44%", C.a], [130, "2-7", "12%", C.bad]];

// 6. E tem mais: os filtros do Mercado numa linha, a Liga com uma tabela só e a tela grande e o celular.
export const Mais3: React.FC = () => {
  const f = useCurrentFrame();
  const abre = tw(f, 28, 40);
  const col = tw(f, 70, 92, 0, 1, io);
  const cheio = tw(f, 110, 134, 0, 1, io);
  const botao = tw(f, 126, 144, 18, 26, back);
  return (
    <Cena dur={D3.mais} titulo="E tem mais">
      <div style={{ display: "flex", gap: 22 }}>
        <Mini em={8} nome="Filtros numa linha" sub="Abro mão e Preciso de viram botão.">
          <div style={{ position: "relative", height: 196 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 62, height: 38, borderRadius: 10, background: C.panel2 }} />
              <div style={{ width: 62, height: 38, borderRadius: 10, background: C.panel2 }} />
              <div style={{ flex: 1, height: 38, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21, fontWeight: 700, whiteSpace: "nowrap", color: abre > 0.5 ? ESCURO : C.mut, background: abre > 0.5 ? CLARO : C.panel2 }}>
                {f >= 64 ? "Preciso de: REB" : "Preciso de"}
              </div>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 48, height: 146, borderRadius: 14, padding: 10, background: "rgba(24,34,58,.98)", border: `1.5px solid ${C.line}`, display: "flex", flexWrap: "wrap", gap: 6, alignContent: "flex-start", opacity: abre, scale: String(lerp(0.9, 1, abre)), transformOrigin: "50% 0%" }}>
              {CATS9.map((c, i) => {
                const on = i === 1 && f >= 64;
                return (
                  <div key={c} style={{ width: "calc((100% - 12px) / 3)", height: 37, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, fontWeight: 700, color: on ? C.a : C.mut, background: on ? "rgba(251,146,60,.24)" : "rgba(255,255,255,.07)", border: `1.5px solid ${on ? C.a : "transparent"}` }}>
                    {c}
                  </div>
                );
              })}
            </div>
          </div>
        </Mini>
        <Mini em={52} nome="Liga arrumada" sub="Classificação e playoff numa tabela só.">
          {TABELA.map(([w, camp, pct, cor], i) => (
            <div key={i} style={{ height: 34, margin: "3px 0", borderRadius: 9, background: "rgba(255,255,255,.07)", display: "flex", alignItems: "center", gap: 10, padding: "0 12px" }}>
              <Mono style={{ width: 16, fontSize: 19, color: C.dim }}>{i + 1}</Mono>
              <div style={{ width: w * (1 - 0.3 * col), height: 10, borderRadius: 5, background: "rgba(255,255,255,.24)" }} />
              <div style={{ flex: 1 }} />
              <Mono style={{ flex: "none", whiteSpace: "nowrap", fontSize: 19, color: C.mut }}>{camp}</Mono>
              <Mono style={{ width: 58 * col, overflow: "hidden", textAlign: "right", fontSize: 19, color: cor, opacity: col }}>{pct}</Mono>
            </div>
          ))}
        </Mini>
        <Mini em={96} nome="Monitor e celular" sub="Monitor inteiro e botões maiores.">
          <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
            <div style={{ flex: 1 }}>
              <div style={{ height: 136, borderRadius: 12, border: "3px solid rgba(255,255,255,.4)", padding: 8, display: "flex", justifyContent: "center" }}>
                <div style={{ width: `${lerp(52, 100, cheio)}%`, display: "flex", gap: 6 }}>
                  <div style={{ flex: 1, borderRadius: 6, background: "rgba(251,146,60,.5)" }} />
                  <div style={{ flex: 1, borderRadius: 6, background: "rgba(96,165,250,.5)" }} />
                  <div style={{ flex: 1, borderRadius: 6, background: "rgba(255,255,255,.2)" }} />
                </div>
              </div>
              <div style={{ width: 70, height: 12, margin: "0 auto", borderRadius: "0 0 8px 8px", background: "rgba(255,255,255,.4)" }} />
            </div>
            <div style={{ width: 78, height: 148, borderRadius: 16, border: "3px solid rgba(255,255,255,.4)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
              {["−", "+"].map((s) => (
                <div key={s} style={{ width: botao * 1.7, height: botao * 1.7, borderRadius: "50%", background: C.a, color: ESCURO, display: "flex", alignItems: "center", justifyContent: "center", fontSize: botao, fontWeight: 700, lineHeight: 1 }}>
                  {s}
                </div>
              ))}
            </div>
          </div>
        </Mini>
      </div>
    </Cena>
  );
};
