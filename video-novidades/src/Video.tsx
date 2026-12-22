import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { D } from "./theme";
import { Fundo } from "./ui";
import { Abre, Fecho } from "./scenes/Abre";
import { Honestas } from "./scenes/Honestas";
import { Cabo } from "./scenes/Cabo";
import { Mesa } from "./scenes/Mesa";
import { Grafico } from "./scenes/Grafico";
import { Mais } from "./scenes/Mais";

export const Novidades: React.FC = () => (
  <AbsoluteFill>
    <Fundo />
    <Series>
      <Series.Sequence name="Abertura" durationInFrames={D.abre}><Abre /></Series.Sequence>
      <Series.Sequence name="Chances mais honestas" durationInFrames={D.honestas}><Honestas /></Series.Sequence>
      <Series.Sequence name="Cabo de guerra e categorias" durationInFrames={D.cabo}><Cabo /></Series.Sequence>
      <Series.Sequence name="Ao vivo em mesa" durationInFrames={D.mesa}><Mesa /></Series.Sequence>
      <Series.Sequence name="Gráfico e aviso" durationInFrames={D.grafico}><Grafico /></Series.Sequence>
      <Series.Sequence name="E tem mais" durationInFrames={D.mais}><Mais /></Series.Sequence>
      <Series.Sequence name="Fecho" durationInFrames={D.fecho}><Fecho /></Series.Sequence>
    </Series>
  </AbsoluteFill>
);
