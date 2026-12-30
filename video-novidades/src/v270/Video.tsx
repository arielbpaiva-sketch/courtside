import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { D } from "../theme";
import { Fundo } from "../ui";
import { Abre, Fecho } from "../scenes/Abre";
import { Cem, D3, Janela, Jogada, Mais3, MercadoCheio, Visoes } from "./Cenas";

// Versão 2.7.0, Jogada ensaiada: a mesma abertura e o mesmo fecho dos vídeos anteriores, com seis cenas novas no meio.
export const Novidades270: React.FC = () => (
  <AbsoluteFill>
    <Fundo />
    <Series>
      <Series.Sequence name="Abertura" durationInFrames={D.abre}><Abre /></Series.Sequence>
      <Series.Sequence name="Planejamento em três visões" durationInFrames={D3.visoes}><Visoes /></Series.Sequence>
      <Series.Sequence name="Próxima jogada na Home" durationInFrames={D3.jogada}><Jogada /></Series.Sequence>
      <Series.Sequence name="Streaming olha 100 livres" durationInFrames={D3.cem}><Cem /></Series.Sequence>
      <Series.Sequence name="Mercado na tela inteira" durationInFrames={D3.mercado}><MercadoCheio /></Series.Sequence>
      <Series.Sequence name="A troca abre numa janela" durationInFrames={D3.janela}><Janela /></Series.Sequence>
      <Series.Sequence name="E tem mais" durationInFrames={D3.mais}><Mais3 /></Series.Sequence>
      <Series.Sequence name="Fecho" durationInFrames={D.fecho}><Fecho /></Series.Sequence>
    </Series>
  </AbsoluteFill>
);
