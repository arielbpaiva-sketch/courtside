import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { D } from "../theme";
import { Fundo } from "../ui";
import { Abre, Fecho } from "../scenes/Abre";
import { Atalhos, D4, Letra, MesaCurta, Noticias, Placar } from "./Cenas";

// Versão 2.9.0, Ginásio novo: a mesma abertura e o mesmo fecho dos vídeos anteriores, com cinco cenas novas no meio.
export const Novidades290: React.FC = () => (
  <AbsoluteFill>
    <Fundo roxo={false} />
    <Series>
      <Series.Sequence name="Abertura" durationInFrames={D.abre}><Abre /></Series.Sequence>
      <Series.Sequence name="Letra maior no celular" durationInFrames={D4.letra}><Letra /></Series.Sequence>
      <Series.Sequence name="Mesa do Ao vivo mais curta" durationInFrames={D4.mesa}><MesaCurta /></Series.Sequence>
      <Series.Sequence name="Liga e Home no celular" durationInFrames={D4.atalhos}><Atalhos /></Series.Sequence>
      <Series.Sequence name="Números de placar" durationInFrames={D4.placar}><Placar /></Series.Sequence>
      <Series.Sequence name="Notícias mais diretas" durationInFrames={D4.noticias}><Noticias /></Series.Sequence>
      <Series.Sequence name="Fecho" durationInFrames={D.fecho}><Fecho /></Series.Sequence>
    </Series>
  </AbsoluteFill>
);
