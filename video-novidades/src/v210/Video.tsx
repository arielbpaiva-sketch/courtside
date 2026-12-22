import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { D } from "../theme";
import { Fundo } from "../ui";
import { Abre, Fecho } from "../scenes/Abre";
import { AoVivo, D2, Lateral, Mais2, MesaCel, Playoffs } from "./Cenas";

// Versão 2.1.0, Prancheta: a mesma abertura e o mesmo fecho do vídeo anterior, com cinco cenas novas no meio.
export const Novidades210: React.FC = () => (
  <AbsoluteFill>
    <Fundo />
    <Series>
      <Series.Sequence name="Abertura" durationInFrames={D.abre}><Abre /></Series.Sequence>
      <Series.Sequence name="Menu na lateral" durationInFrames={D2.lateral}><Lateral /></Series.Sequence>
      <Series.Sequence name="Ao vivo com mais espaço" durationInFrames={D2.aovivo}><AoVivo /></Series.Sequence>
      <Series.Sequence name="Mesa nova no celular" durationInFrames={D2.mesa}><MesaCel /></Series.Sequence>
      <Series.Sequence name="Seus playoffs" durationInFrames={D2.playoffs}><Playoffs /></Series.Sequence>
      <Series.Sequence name="E tem mais" durationInFrames={D2.mais}><Mais2 /></Series.Sequence>
      <Series.Sequence name="Fecho" durationInFrames={D.fecho}><Fecho /></Series.Sequence>
    </Series>
  </AbsoluteFill>
);
