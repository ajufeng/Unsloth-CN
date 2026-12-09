// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ParamSlider } from "@/features/chat";
import { PillTabs } from "@/features/model-picker/components/model-selector/pill-tabs";
import type { ReactNode } from "react";
import { INDEX_TTS2_EMOTIONS } from "../clone-policy";
import { AudioSourceInput } from "../components/audio-source-input";
import { Field, FieldLabel } from "../components/field";
import { InstructionsField } from "../components/instructions-fields";
import {
  type CloneDescriptionValue,
  type CosyVoiceMode,
  type CosyVoiceModeValue,
  type EmotionMode,
  type EmotionValue,
  type ExpressivenessValue,
  F5_DIALECTS,
  type SpeedDialectValue,
  type TimbreOnlyValue,
  chatterboxExpressivenessLogic,
  cloneDescriptionLogic,
  cosyVoiceModeLogic,
  emotionSourceProblem,
  f5SpeedDialectLogic,
  indexTts2EmotionLogic,
  qwen3TimbreLogic,
} from "./panel-logic";
import type { AudioToolPanel } from "./types";
import { translate } from "@/i18n";

export function PanelSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-3" aria-label={title}>
      <div className="grid gap-0.5">
        <h3 className="text-ui-13 font-medium text-foreground">{title}</h3>
        {hint ? (
          <p className="text-ui-12 leading-normal text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

const cloneDescriptionPanel: AudioToolPanel<CloneDescriptionValue> = {
  ...cloneDescriptionLogic,
  Component: ({ value, onChange, disabled }) => (
    <InstructionsField
      instructionsKind="voice"
      musicNeedsDescription={false}
      cloning={true}
      disabled={disabled}
      audioInstructions={value.instructions}
      setAudioInstructions={(instructions) =>
        onChange({ ...value, instructions })
      }
    />
  ),
};

const qwen3TimbrePanel: AudioToolPanel<TimbreOnlyValue> = {
  ...qwen3TimbreLogic,
  Component: ({ value, onChange, disabled }) => (
    <div className="grid gap-2">
      <FieldLabel
        htmlFor="clone-timbre-only"
        className="flex items-center justify-between gap-3 text-ui-13 font-medium text-foreground"
      >
        Timbre only
        <Switch
          id="clone-timbre-only"
          checked={value.timbreOnly}
          disabled={disabled}
          onCheckedChange={(timbreOnly) => onChange({ timbreOnly })}
        />
      </FieldLabel>
      <p className="text-ui-12 leading-normal text-muted-foreground">
        Copies the sound of the voice without the clip's words, so no transcript
        is needed. Usually a little less close to the original.
      </p>
    </div>
  ),
};

const indexTts2EmotionPanel: AudioToolPanel<EmotionValue> = {
  ...indexTts2EmotionLogic,
  Component: ({ value, onChange, disabled }) => (
    <PanelSection
      title={translate("audio.page.emotion")}
      hint={translate("audio.page.optional_leave_it_empty_for_the_reference_s_own_")}
    >
      <PillTabs
        ariaLabel={translate("audio.page.emotion_source")}
        value={value.mode}
        onValueChange={(mode) =>
          onChange({ ...value, mode: mode as EmotionMode })
        }
        disabled={disabled}
        fit={true}
        compact={true}
        className="[&>button]:px-3"
        tabs={[
          { value: "text", label: "From text" },
          { value: "audio", label: "From audio" },
          { value: "mixer", label: "Mixer" },
        ]}
      />
      {value.mode === "text" ? (
        <Field
          label={translate("audio.page.describe_the_emotion")}
          htmlFor="clone-emotion-text"
          hint={translate("audio.page.a_few_words_such_as_excited_and_a_little_nervous")}
        >
          <Textarea
            id="clone-emotion-text"
            value={value.text}
            disabled={disabled}
            onChange={(event) =>
              onChange({ ...value, text: event.target.value })
            }
            className="min-h-16"
          />
        </Field>
      ) : value.mode === "audio" ? (
        <AudioSourceInput
          id="clone-emotion-audio"
          label={translate("audio.page.emotion_clip")}
          hint={translate("audio.page.its_mood_is_copied_not_its_voice")}
          value={value.source}
          onChange={(source) => onChange({ ...value, source })}
          onStatusChange={(status) => {
            const sourceProblem = emotionSourceProblem(status);
            if (sourceProblem !== (value.sourceProblem ?? null)) {
              onChange({ ...value, sourceProblem });
            }
          }}
          disabled={disabled}
          allowSavedVoice={false}
        />
      ) : (
        <div className="grid gap-2">
          {INDEX_TTS2_EMOTIONS.map((emotion, index) => (
            <ParamSlider
              key={emotion.key}
              label={emotion.label}
              value={value.vector[index] ?? 0}
              min={0}
              max={1}
              step={0.05}
              disabled={disabled}
              inline={true}
              onChange={(next) => {
                const vector = INDEX_TTS2_EMOTIONS.map((_, i) =>
                  i === index ? next : (value.vector[i] ?? 0),
                );
                onChange({ ...value, vector });
              }}
            />
          ))}
        </div>
      )}
      <ParamSlider
        label={translate("audio.page.strength")}
        value={value.alpha}
        min={0}
        max={1}
        step={0.05}
        disabled={disabled}
        info={translate("audio.page.how_strongly_the_emotion_colours_the_voice")}
        onChange={(alpha) => onChange({ ...value, alpha })}
      />
    </PanelSection>
  ),
};

const chatterboxExpressivenessPanel: AudioToolPanel<ExpressivenessValue> = {
  ...chatterboxExpressivenessLogic,
  Component: ({ value, onChange, disabled }) => (
    <PanelSection
      title={translate("audio.page.expressiveness")}
      hint={translate("audio.page.the_first_run_with_a_new_voice_or_setting_takes_")}
    >
      <ParamSlider
        label={translate("audio.page.intensity")}
        value={value.exaggeration}
        min={0}
        max={2}
        step={0.05}
        disabled={disabled}
        info={translate("audio.page.higher_is_more_dramatic_0_5_is_natural")}
        onChange={(exaggeration) => onChange({ ...value, exaggeration })}
      />
      <ParamSlider
        label={translate("audio.page.guidance")}
        value={value.guidance}
        min={0}
        max={5}
        step={0.05}
        disabled={disabled}
        info={translate("audio.page.how_closely_the_delivery_follows_the_reference_l")}
        onChange={(guidance) => onChange({ ...value, guidance })}
      />
    </PanelSection>
  ),
};

const cosyVoiceModePanel: AudioToolPanel<CosyVoiceModeValue> = {
  ...cosyVoiceModeLogic,
  Component: ({ value, onChange, disabled }) => (
    <PanelSection
      title={translate("audio.page.mode")}
      hint={
        value.mode === "zero_shot"
          ? "Same language: speaks in the clip's language, using what's said in it."
          : value.mode === "cross_lingual"
            ? "Cross-lingual: speaks another language in the same voice. No transcript needed."
            : "Instruct: the same voice, delivered the way you describe."
      }
    >
      <PillTabs
        ariaLabel={translate("audio.page.mode")}
        value={value.mode}
        onValueChange={(mode) =>
          onChange({ ...value, mode: mode as CosyVoiceMode })
        }
        disabled={disabled}
        fit={true}
        compact={true}
        className="[&>button]:px-3"
        tabs={[
          { value: "zero_shot", label: "Same language" },
          { value: "cross_lingual", label: "Cross-lingual" },
          { value: "instruct", label: "Instruct" },
        ]}
      />
      {value.mode === "instruct" ? (
        <Field label={translate("audio.page.instruction")} htmlFor="clone-instruction">
          <Textarea
            id="clone-instruction"
            value={value.instruction}
            disabled={disabled}
            placeholder={translate("audio.page.speak_slowly_in_a_calm_and_warm_tone")}
            onChange={(event) =>
              onChange({ ...value, instruction: event.target.value })
            }
            className="min-h-16"
          />
        </Field>
      ) : null}
    </PanelSection>
  ),
};

const f5SpeedDialectPanel: AudioToolPanel<SpeedDialectValue> = {
  ...f5SpeedDialectLogic,
  Component: ({ value, onChange, disabled, specs }) => (
    <PanelSection title={translate("audio.page.speed_and_dialect")}>
      <ParamSlider
        label={translate("audio.page.speed")}
        value={value.speed}
        min={0.5}
        max={2}
        step={0.05}
        disabled={disabled}
        format={(v) => `${v.toFixed(2)}×`}
        onChange={(speed) => onChange({ ...value, speed })}
      />
      {specs.some((spec) => spec.name === "dialect") ? (
        <div className="grid gap-2">
          <FieldLabel
            htmlFor="clone-dialect"
            className="text-ui-13 font-medium text-foreground"
          >
            Dialect
          </FieldLabel>
          <Select
            value={value.dialect}
            onValueChange={(dialect) => onChange({ ...value, dialect })}
            disabled={disabled}
          >
            <SelectTrigger id="clone-dialect" size="sm" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {F5_DIALECTS.map((dialect) => (
                <SelectItem key={dialect.value} value={dialect.value}>
                  {dialect.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
    </PanelSection>
  ),
};

export const CLONE_TOOL_PANELS = [
  cloneDescriptionPanel,
  qwen3TimbrePanel,
  indexTts2EmotionPanel,
  chatterboxExpressivenessPanel,
  cosyVoiceModePanel,
  f5SpeedDialectPanel,
] as const;
