// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ParamSlider } from "@/features/chat";
import { Field } from "../components/field";
import type { SpeakConnection } from "../hooks/use-speak-connection";
import { RecommendedModelPicks } from "../components/recommended-model-picks";
import { TtsOutput, TtsRailFields } from "./tts-workspace";
import { useT } from "@/i18n";

export function SpeakRail(
  props: Omit<ComponentProps<typeof TtsRailFields>, "musicGeneration">,
) {
  return <TtsRailFields {...props} musicGeneration={false} />;
}

export function SpeakConnectionRail({
  connection,
  prompt,
  setPrompt,
  instructions,
  setInstructions,
  setVoice,
  setSpeed,
  disabled,
}: {
  connection: SpeakConnection;
  prompt: string;
  setPrompt: (value: string) => void;
  instructions: string;
  setInstructions: (value: string) => void;
  setVoice: (value: string) => void;
  setSpeed: (value: number) => void;
  disabled: boolean;
}) {
  const t = useT();
  return (
    <>
      <Field
        label={t("audio.page.text")}
        htmlFor="audio-prompt"
        hint={`What ${connection.providerName} should say. The clip lands in the gallery.`}
      >
        <Textarea
          data-type-to-activate="prompt"
          id="audio-prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={t("audio.page.type_the_sentence_to_speak")}
          className="min-h-28"
        />
      </Field>
      <Field
        label={t("audio.page.voice")}
        htmlFor="audio-connection-voice"
        hint={t("audio.page.a_voice_the_connection_offers_empty_uses_alloy")}
      >
        <Input
          id="audio-connection-voice"
          value={connection.voice}
          onChange={(event) => setVoice(event.target.value)}
          placeholder="alloy"
        />
      </Field>
      <Field
        label={t("audio.page.style_instructions")}
        htmlFor="audio-instructions"
        hint={t("audio.page.optional_sent_to_models_that_take_instructions_o")}
      >
        <Textarea
          id="audio-instructions"
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          placeholder={t("audio.page.warm_measured_delivery_with_a_calm_conversationa")}
          className="min-h-24"
        />
      </Field>
      <ParamSlider
        label={t("audio.page.speed")}
        value={connection.speed}
        min={0.25}
        max={connection.maxSpeed}
        step={0.05}
        onChange={setSpeed}
        disabled={disabled}
      />
    </>
  );
}

export function SpeakOutput(
  {
    modelReady,
    recommendedModels = [],
    onPickModel,
    ...props
  }: Omit<ComponentProps<typeof TtsOutput>, "emptyText" | "emptyActions"> & {
    modelReady: boolean;
    recommendedModels?: readonly { id: string; name: string }[];
    onPickModel?: (id: string) => void;
  },
) {
  return (
    <TtsOutput
      {...props}
      emptyActions={
        modelReady ? null : (
          <RecommendedModelPicks models={recommendedModels} onPick={onPickModel} />
        )
      }
      emptyTitle="Generated speech will appear here"
      emptyText={
        modelReady
          ? "Type a sentence and press Generate."
          : "Load a speech model, type a sentence, and press Generate. For a conversation between several voices, load VibeVoice and write one line per speaker, like \"Speaker 1: Hi.\""
      }
    />
  );
}
