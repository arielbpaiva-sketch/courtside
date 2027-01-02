import React from "react";
import { Easing, useCurrentFrame } from "remotion";
import { loadFont as loadSaira } from "@remotion/google-fonts/SairaCondensed";
import { C, back, tw } from "../theme";
import { Card, Cena } from "../ui";

// Vídeo da versão 2.9.0 (Ginásio novo). Duração de cada cena, em quadros: com a abertura e o fecho (75 cada) soma 900.
export const D4 = { letra: 140, mesa: 160, atalhos: 170, placar: 150, noticias: 130 };

// a letra de placar que entrou no app nesta versão
const PLACAR = loadSaira("normal", { weights: ["600", "700"], subsets: ["latin"] }).fontFamily;
const io = Easing.inOut(Easing.cubic);
const CLARO = "#eef2f8";
const ESCURO = "#0a0f1c";
const AMARELO = "#facc15";

const Num: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <span style={{ fontFamily: PLACAR, fontWeight: 700, fontVariantNumeric: "tabular-nums", lineHeight: 1, ...style }}>{children}</span>
);

const Av: React.FC<{ size: number; cor: string }> = ({ size, cor }) => (
  <div style={{ width: size, height: size, flex: "none", borderRadius: "50%", background: `radial-gradient(circle at 50% 36%, rgba(255,255,255,.5) 0 22%, ${cor} 23% 100%)` }} />
);

/* ---- 1. a letra do app cresce junto com o ajuste do iPhone ---- */
const PASSOS = 5;
export const Letra: React.FC = () => {
  const f = useCurrentFrame();
  const p = tw(f, 30, 50, 0, 0.5, io) + tw(f, 62, 82, 0, 0.5, io);
  const k = 1 + p * 0.5;
  return (
    <Cena dur={D4.letra} titulo="Letra maior no celular" legenda="Acompanha o tamanho escolhido no iPhone." legendaEm={34}>
      <div style={{ display: "flex", gap: 28, height: 450 }}>
        <Card style={{ width: 430, padding: "0 40px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 46 }}>
          <div style={{ fontSize: 34, fontWeight: 600, color: C.mut }}>Tamanho do texto</div>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <span style={{ fontSize: 30, fontWeight: 600 }}>A</span>
            <div style={{ position: "relative", flex: 1, height: 44 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 20, height: 4, borderRadius: 2, background: "rgba(255,255,255,.25)" }} />
              {Array.from({ length: PASSOS }, (_, i) => (
                <div key={i} style={{ position: "absolute", left: `${(i / (PASSOS - 1)) * 100}%`, top: 14, width: 4, height: 16, marginLeft: -2, borderRadius: 2, background: "rgba(255,255,255,.25)" }} />
              ))}
              <div style={{ position: "absolute", left: `${25 + p * 50}%`, top: 2, width: 40, height: 40, marginLeft: -20, borderRadius: "50%", background: "#fff", boxShadow: "0 4px 12px rgba(0,0,0,.5)" }} />
            </div>
            <span style={{ fontSize: 52, fontWeight: 600 }}>A</span>
          </div>
        </Card>
        <Card style={{ flex: 1, overflow: "hidden", padding: "0 40px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          {[
            ["LeBron James", "PHI · PF", [["15", "PTS"], ["8", "REB"], ["9", "AST"]]],
            ["Payton Pritchard", "BOS · PG", [["2", "PTS"], ["1", "REB"], ["1", "AST"]]],
          ].map(([nome, time, nums], i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 26, padding: "26px 0", borderTop: i ? `1.5px solid ${C.line}` : undefined }}>
              <Av size={92} cor={i ? C.b : C.a} />
              <div style={{ whiteSpace: "nowrap" }}>
                <div style={{ fontSize: 34 * k, fontWeight: 700, letterSpacing: "-.02em", lineHeight: 1.15 }}>{nome as string}</div>
                <div style={{ fontSize: 24 * k, color: C.dim, lineHeight: 1.25 }}>{time as string}</div>
                <div style={{ fontSize: 24 * k, color: C.mut, lineHeight: 1.3, display: "flex", gap: 16 }}>
                  {(nums as string[][]).map(([n, c]) => (
                    <span key={c}>
                      <b style={{ color: C.tx }}>{n}</b> {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </Cena>
  );
};

/* ---- 2. a linha de cada jogador na Mesa encolhe e cabem mais na tela ---- */
const COLS = ["PTS", "REB", "AST", "STL", "BLK", "3PM", "TO", "FG", "FT"];
const MESA: [string, string, string[]][] = [
  ["LeBron James", "Q4 4:08", ["15", "8", "9", "0", "0", "1", "5", "6/14", "4/4"]],
  ["Jabari Smith Jr.", "Q3 4:59", ["10", "3", "1", "1", "0", "1", "1", "3/7", "2/2"]],
  ["Ausar Thompson", "Final", ["14", "10", "6", "1", "1", "0", "1", "6/8", "2/4"]],
  ["Payton Pritchard", "Q2 10:59", ["2", "1", "1", "0", "1", "0", "0", "1/4", "–"]],
];
export const MesaCurta: React.FC = () => {
  const f = useCurrentFrame();
  const p = tw(f, 46, 76, 0, 1, io);
  const alt = 236 - p * 151;
  const velho = tw(f, 48, 60, 1, 0, Easing.linear);
  const novo = tw(f, 52, 66, 0, 1, Easing.linear);
  return (
    <Cena dur={D4.mesa} titulo="Mesa do Ao vivo mais curta" legenda="Cada jogador em uma linha, e o placar preso no topo." legendaEm={70}>
      <Card style={{ height: 450, overflow: "hidden" }}>
        <div style={{ height: 66, display: "flex", alignItems: "center", justifyContent: "center", gap: 22, fontSize: 30, fontWeight: 600, background: "rgba(255,255,255,.06)", borderBottom: `1.5px solid ${C.line}` }}>
          Estreiters
          <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Num style={{ fontSize: 50, color: C.a }}>8</Num>
            <span style={{ color: C.dim }}>×</span>
            <Num style={{ fontSize: 50, color: C.b }}>1</Num>
          </span>
          Fox Trotters
        </div>
        <div style={{ height: 38 * p, opacity: novo, display: "flex", alignItems: "center", padding: "0 34px", overflow: "hidden" }}>
          {COLS.map((c) => (
            <div key={c} style={{ flex: 1, textAlign: "center", fontSize: 23, fontWeight: 600, color: C.dim }}>{c}</div>
          ))}
        </div>
        {MESA.map(([nome, sit, v], i) => (
          <div key={nome} style={{ position: "relative", height: alt, borderTop: i ? `1.5px solid ${C.line}` : undefined, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 34, top: 18 - p * 9, display: "flex", alignItems: "baseline", gap: 16, whiteSpace: "nowrap" }}>
              <span style={{ fontSize: 34 - p * 5, fontWeight: 700, letterSpacing: "-.02em" }}>{nome}</span>
              <span style={{ fontSize: 24, color: C.dim }}>{sit}</span>
            </div>
            <div style={{ position: "absolute", left: 34, right: 34, top: 72, display: "grid", gridTemplateColumns: "repeat(5,1fr)", rowGap: 10, opacity: velho }}>
              {v.map((n, j) => (
                <div key={j} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.1 }}>{n}</div>
                  <div style={{ fontSize: 22, color: C.dim, lineHeight: 1.15 }}>{COLS[j]}</div>
                </div>
              ))}
            </div>
            <div style={{ position: "absolute", left: 34, right: 34, top: 76 - p * 31, display: "flex", opacity: novo }}>
              {v.map((n, j) => (
                <div key={j} style={{ flex: 1, textAlign: "center", fontSize: 28, fontWeight: 600, lineHeight: 1.15, fontVariantNumeric: "tabular-nums" }}>{n}</div>
              ))}
            </div>
          </div>
        ))}
      </Card>
    </Cena>
  );
};

/* ---- 3. atalhos da Liga e as três categorias da Home ---- */
const ABAS = ["Tabela", "MVP", "GM", "Movimentações"];
const ABA_L = [90, 64, 46, 212];
const ABA_G = 30;
const SECOES: [string, [string, string][]][] = [
  ["Classificação", [["Bola8 Team", "99%"], ["Fox Trotters", "73%"], ["Estreiters", "72%"]]],
  ["Corrida MVP", [["Cooper Flagg", "1º"], ["Victor Wembanyama", "2º"], ["Luka Doncic", "3º"]]],
  ["GM do ano", [["Bola8 Team", "79"], ["Fox Trotters", "76"], ["Estreiters", "61"]]],
  ["Movimentações", [["Neemias Queta", "entrou"], ["Jalen Duren", "entrou"], ["Ace Bailey", "saiu"]]],
];
const SEC_H = 318;
const TRES: [string, string, string, number, boolean][] = [["FG%", "47.8", "46.9", 62, true], ["TO", "41", "44", 57, true], ["PTS", "377", "365", 73, true]];
export const Atalhos: React.FC = () => {
  const f = useCurrentFrame();
  // toques: MVP no quadro 30 e Movimentações no 62
  const a = tw(f, 30, 44, 0, 1, io) + tw(f, 62, 78, 0, 2, io);
  const pos = (i: number) => ABA_L.slice(0, i).reduce((s, w) => s + w + ABA_G, 0);
  const i0 = Math.min(3, Math.floor(a));
  const i1 = Math.min(3, i0 + 1);
  const r = a - i0;
  const x = pos(i0) + (pos(i1) - pos(i0)) * r;
  const w = ABA_L[i0] + (ABA_L[i1] - ABA_L[i0]) * r;
  const ativa = Math.round(a);
  return (
    <Cena dur={D4.atalhos} titulo="Liga e Home no celular" legenda="Menos rolagem até o que decide a semana." legendaEm={40}>
      <div style={{ display: "flex", gap: 28, height: 450 }}>
        <Card style={{ width: 566, overflow: "hidden" }}>
          <div style={{ position: "relative", height: 78, display: "flex", alignItems: "center", gap: ABA_G, padding: "0 30px", borderBottom: `1.5px solid ${C.line}` }}>
            {ABAS.map((t, i) => (
              <div key={t} style={{ width: ABA_L[i], textAlign: "center", fontSize: 27, fontWeight: 600, letterSpacing: "-.02em", whiteSpace: "nowrap", color: i === ativa ? C.tx : C.dim }}>{t}</div>
            ))}
            <div style={{ position: "absolute", left: 30 + x, bottom: 0, width: w, height: 5, borderRadius: 3, background: CLARO }} />
          </div>
          <div style={{ height: 370, overflow: "hidden" }}>
            <div style={{ translate: `0px ${-a * SEC_H}px` }}>
              {SECOES.map(([t, ls]) => (
                <div key={t} style={{ height: SEC_H, padding: "24px 32px 0" }}>
                  <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-.02em", marginBottom: 10 }}>{t}</div>
                  {ls.map(([n, v]) => (
                    <div key={n} style={{ height: 68, display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `1.5px solid ${C.line}`, fontSize: 30, color: n === "Estreiters" ? C.a : C.mut }}>
                      {n}
                      <span style={{ fontWeight: 700, color: v === "entrou" ? C.good : v === "saiu" ? C.bad : n === "Estreiters" ? C.a : C.tx }}>{v}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </Card>
        <Card style={{ flex: 1, padding: "28px 34px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 30, color: C.mut }}>
            Mais disputadas
            <span style={{ color: C.tx, fontWeight: 600, borderBottom: `3px solid ${C.tx}`, opacity: tw(f, 112, 124), scale: String(tw(f, 112, 126, 0.9, 1, back)) }}>Ver as 9</span>
          </div>
          <div style={{ display: "flex", gap: 20, marginTop: 42 }}>
            {TRES.map(([c, m, o, pc], i) => {
              const e = 10 + i * 6;
              return (
                <div key={c} style={{ flex: 1, textAlign: "center", opacity: tw(f, e, e + 10), translate: `0px ${tw(f, e, e + 18, 24, 0)}px` }}>
                  <div style={{ fontSize: 30, fontWeight: 600, color: C.mut, marginBottom: 14 }}>{c}</div>
                  <div style={{ background: "rgba(251,146,60,.2)", borderRadius: 10, padding: "12px 0" }}>
                    <Num style={{ fontSize: 62, color: C.a }}>{m}</Num>
                  </div>
                  <div style={{ padding: "14px 0" }}>
                    <Num style={{ fontSize: 50, fontWeight: 600, color: C.dim }}>{o}</Num>
                  </div>
                  <div style={{ display: "flex", gap: 4, height: 8 }}>
                    <div style={{ width: `${tw(f, 84 + i * 6, 108 + i * 6, 50, pc)}%`, background: C.a, borderRadius: 4 }} />
                    <div style={{ flex: 1, background: C.b, borderRadius: 4 }} />
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 600, color: C.a, marginTop: 12 }}>{Math.round(tw(f, 84 + i * 6, 108 + i * 6, 50, pc))}%</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </Cena>
  );
};

/* ---- 4. a letra de placar, a cor do time e os avisos em amarelo ---- */
export const Placar: React.FC = () => {
  const f = useCurrentFrame();
  const n = f < 26 ? 6 : f < 38 ? 7 : 8;
  const bate = n === 6 ? 1 : n === 7 ? tw(f, 26, 36, 1.18, 1, back) : tw(f, 38, 52, 1.24, 1, back);
  const ch = tw(f, 20, 66, 50, 88, Easing.out(Easing.cubic));
  return (
    <Cena dur={D4.placar} titulo="Números de placar" legenda="A cor do seu time marca só o que é seu." legendaEm={62}>
      <Card style={{ height: 450, padding: "26px 44px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 46 }}>
          <div style={{ width: 300, textAlign: "right", fontSize: 40, fontWeight: 700, letterSpacing: "-.02em" }}>Estreiters</div>
          <Num style={{ fontSize: 220, color: C.a, width: 120, textAlign: "center", scale: String(bate) }}>{n}</Num>
          <span style={{ fontSize: 54, color: C.dim }}>×</span>
          <Num style={{ fontSize: 220, color: C.b, width: 120, textAlign: "center" }}>1</Num>
          <div style={{ width: 300, fontSize: 40, fontWeight: 700, letterSpacing: "-.02em" }}>Fox Trotters</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Num style={{ fontSize: 66, color: C.a, width: 104 }}>{Math.round(ch)}%</Num>
          <div style={{ flex: 1, display: "flex", gap: 5, height: 24 }}>
            <div style={{ width: `${ch}%`, background: C.a, borderRadius: 12 }} />
            <div style={{ width: "2%", background: "rgba(255,255,255,.3)", borderRadius: 12 }} />
            <div style={{ flex: 1, background: C.b, borderRadius: 12 }} />
          </div>
          <Num style={{ fontSize: 66, color: C.b, width: 104, textAlign: "right" }}>{Math.round(98 - ch)}%</Num>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 20 }}>
          {[
            ["Seu time", C.a, "rgba(251,146,60,.2)"],
            ["Waiver 29 h", AMARELO, "rgba(250,204,21,.16)"],
            ["Dúvida", AMARELO, "rgba(250,204,21,.16)"],
            ["Ver plano", ESCURO, CLARO],
          ].map(([t, cor, bg], i) => {
            const e = 70 + i * 7;
            return (
              <div key={t} style={{ padding: "12px 26px", borderRadius: 12, fontSize: 32, fontWeight: 600, color: cor, background: bg, opacity: tw(f, e, e + 8), scale: String(tw(f, e, e + 14, 0.86, 1, back)) }}>{t}</div>
            );
          })}
        </div>
      </Card>
    </Cena>
  );
};

/* ---- 5. a notícia perde os parágrafos repetidos e a tabela sobe ---- */
const Barras: React.FC<{ ls: number[] }> = ({ ls }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 20 }}>
    {ls.map((w, i) => (
      <div key={i} style={{ width: `${w}%`, height: 14, borderRadius: 7, background: "rgba(255,255,255,.2)" }} />
    ))}
  </div>
);
export const Noticias: React.FC = () => {
  const f = useCurrentFrame();
  const some = tw(f, 34, 46, 1, 0);
  const alt = tw(f, 40, 62, 1, 0, io);
  return (
    <Cena dur={D4.noticias} titulo="Notícias mais diretas" legenda="A abertura, um parágrafo e a tabela." legendaEm={50}>
      <div style={{ display: "flex", gap: 28, height: 450 }}>
        <Card style={{ flex: 1, overflow: "hidden", padding: "30px 38px" }}>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-.025em", lineHeight: 1.2, whiteSpace: "nowrap" }}>Duelo apertado: Bulls 5 × 4 Rocado</div>
          <Barras ls={[100, 92, 71]} />
          <div style={{ height: 156 * alt, opacity: some, overflow: "hidden" }}>
            <Barras ls={[97, 100, 64]} />
            <Barras ls={[100, 88]} />
          </div>
          <div style={{ marginTop: 26 }}>
            <div style={{ display: "flex", fontSize: 26, color: C.dim, height: 46, alignItems: "center" }}>
              <span style={{ flex: 1 }}>Categoria</span>
              <span style={{ width: 150, textAlign: "right" }}>Bulls</span>
              <span style={{ width: 150, textAlign: "right" }}>Rocado</span>
            </div>
            {[["FG%", "51.3", "43.8", 0], ["FT%", "67.8", "84.3", 1], ["3PM", "21", "30", 1]].map(([c, a, b, g]) => (
              <div key={c} style={{ display: "flex", height: 58, alignItems: "center", fontSize: 32, borderTop: `1.5px solid ${C.line}`, fontVariantNumeric: "tabular-nums" }}>
                <span style={{ flex: 1, fontWeight: 600 }}>{c}</span>
                <span style={{ width: 150, textAlign: "right", fontWeight: g ? 400 : 700, color: g ? C.dim : C.tx }}>{a}</span>
                <span style={{ width: 150, textAlign: "right", fontWeight: g ? 700 : 400, color: g ? C.tx : C.dim }}>{b}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card style={{ width: 420, padding: "34px 36px", display: "flex", flexDirection: "column", justifyContent: "center", opacity: tw(f, 62, 74), translate: `${tw(f, 62, 82, 30, 0)}px 0px` }}>
          <div style={{ fontSize: 30, fontWeight: 600, color: C.bad }}>Lesão</div>
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-.025em", lineHeight: 1.14, margin: "14px 0 22px" }}>Stephon Castle vira dúvida</div>
          <div style={{ fontSize: 30, color: C.mut, lineHeight: 1.25 }}>Desde a sua última visita</div>
        </Card>
      </div>
    </Cena>
  );
};
