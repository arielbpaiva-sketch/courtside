import React from "react";
import { Composition } from "remotion";
import { Novidades } from "./Video";
import { Novidades210 } from "./v210/Video";
import { Novidades270 } from "./v270/Video";
import { TOTAL } from "./theme";

// Um vídeo por versão: Novidades é o da 2.0.0 (22/12/2026), Novidades210, o da 2.1.0, e Novidades270, o da 2.7.0.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Novidades" component={Novidades} durationInFrames={TOTAL} fps={30} width={1280} height={720} />
    <Composition id="Novidades210" component={Novidades210} durationInFrames={TOTAL} fps={30} width={1280} height={720} />
    <Composition id="Novidades270" component={Novidades270} durationInFrames={TOTAL} fps={30} width={1280} height={720} />
  </>
);
