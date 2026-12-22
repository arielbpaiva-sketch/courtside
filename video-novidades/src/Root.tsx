import React from "react";
import { Composition } from "remotion";
import { Novidades } from "./Video";
import { TOTAL } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="Novidades" component={Novidades} durationInFrames={TOTAL} fps={30} width={1280} height={720} />
);
