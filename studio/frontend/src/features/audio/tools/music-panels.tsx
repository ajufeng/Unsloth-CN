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
import { Field, FieldLabel } from "../components/field";
import { PanelSection } from "./clone-panels";
import {
  ACE_STEP_BPM,
  ACE_STEP_KEYS,
  ACE_STEP_TIME_SIGNATURES,
  type AceStepMusicalValue,
  STABLE_AUDIO_SAMPLERS,
  type StableAudioSamplerValue,
  YUE_COT_LABELS,
  type YueCompositionValue,
  type YueCot,
  aceStepMusicalLogic,
  stableAudioSamplerLogic,
  stepsRange,
  yueCompositionLogic,
} from "./music-panel-logic";
import type { AudioToolPanel } from "./types";
import { translate } from "@/i18n";

/** Radix forbids an empty item value. */
const AUTO = "auto";

function AutoSelect({
  id,
  value,
  onChange,
  options,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  options: readonly { value: string; label: string }[];
  disabled: boolean;
}) {
  return (
    <Select
      value={value || AUTO}
      onValueChange={(next) => onChange(next === AUTO ? "" : next)}
      disabled={disabled}
    >
      <SelectTrigger id={id} size="sm" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={AUTO}>{translate("audio.page.auto")}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export const aceStepMusicalPanel: AudioToolPanel<AceStepMusicalValue> = {
  ...aceStepMusicalLogic,
  Component: ({ value, onChange, disabled }) => (
    <PanelSection
      title={translate("audio.page.musical_controls")}
      hint={translate("audio.page.optional_anything_left_on_auto_is_chosen_by_the_")}
    >
      <div className="grid gap-2">
        <FieldLabel
          htmlFor="music-bpm-auto"
          className="flex items-center justify-between gap-3 text-ui-13 font-medium text-foreground"
        >
          Set the tempo
          <Switch
            id="music-bpm-auto"
            checked={value.bpm !== null}
            disabled={disabled}
            onCheckedChange={(on) =>
              onChange({ ...value, bpm: on ? ACE_STEP_BPM.default : null })
            }
          />
        </FieldLabel>
        {value.bpm !== null ? (
          <ParamSlider
            label="BPM"
            value={value.bpm}
            min={ACE_STEP_BPM.min}
            max={ACE_STEP_BPM.max}
            step={1}
            valueSize={4}
            disabled={disabled}
            onChange={(bpm) => onChange({ ...value, bpm })}
          />
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={translate("audio.page.key")} htmlFor="music-key">
          <AutoSelect
            id="music-key"
            value={value.keyscale}
            onChange={(keyscale) => onChange({ ...value, keyscale })}
            options={ACE_STEP_KEYS.map((key) => ({ value: key, label: key }))}
            disabled={disabled}
          />
        </Field>
        <Field label={translate("audio.page.time_signature")} htmlFor="music-time-signature">
          <AutoSelect
            id="music-time-signature"
            value={value.timesignature}
            onChange={(timesignature) => onChange({ ...value, timesignature })}
            options={ACE_STEP_TIME_SIGNATURES}
            disabled={disabled}
          />
        </Field>
      </div>
      <Field
        label={translate("audio.page.keep_out")}
        htmlFor="music-avoid"
        hint={translate("audio.page.sounds_or_styles_to_avoid_such_as_distorted_guit")}
      >
        <Textarea
          id="music-avoid"
          value={value.avoid}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...value, avoid: event.target.value })
          }
          className="min-h-12"
        />
      </Field>
      <Field label={translate("audio.page.sampler")} htmlFor="music-ace-sampler">
        <AutoSelect
          id="music-ace-sampler"
          value={value.sampler}
          onChange={(sampler) => onChange({ ...value, sampler })}
          options={[
            { value: "euler", label: "Euler (faster)" },
            { value: "heun", label: "Heun (smoother, slower)" },
          ]}
          disabled={disabled}
        />
      </Field>
    </PanelSection>
  ),
};

export const yueCompositionPanel: AudioToolPanel<YueCompositionValue> = {
  ...yueCompositionLogic,
  Component: ({ value, onChange, disabled }) => (
    <PanelSection title={translate("audio.page.planning")} hint={YUE_COT_LABELS[value.cot].hint}>
      <PillTabs
        ariaLabel={translate("audio.page.planning")}
        value={value.cot}
        onValueChange={(cot) => onChange({ cot: cot as YueCot })}
        disabled={disabled}
        fit={true}
        compact={true}
        className="[&>button]:px-3"
        tabs={(Object.keys(YUE_COT_LABELS) as YueCot[]).map((cot) => ({
          value: cot,
          label: YUE_COT_LABELS[cot].label,
        }))}
      />
    </PanelSection>
  ),
};

export const stableAudioSamplerPanel: AudioToolPanel<StableAudioSamplerValue> =
  {
    ...stableAudioSamplerLogic,
    Component: ({ value, onChange, disabled, specs }) => {
      const steps = stepsRange(specs);
      return (
        <PanelSection
          title={translate("audio.page.sampler")}
          hint={translate("audio.page.sampler_steps_hint")}
        >
          <Field label={translate("audio.page.method")} htmlFor="music-sa-sampler">
            <AutoSelect
              id="music-sa-sampler"
              value={value.sampler}
              onChange={(sampler) => onChange({ ...value, sampler })}
              options={STABLE_AUDIO_SAMPLERS}
              disabled={disabled}
            />
          </Field>
          <ParamSlider
            label={translate("audio.page.steps")}
            value={value.steps ?? steps.default}
            min={steps.min}
            max={steps.max}
            step={1}
            valueSize={4}
            disabled={disabled}
            onChange={(next) => onChange({ ...value, steps: next })}
          />
        </PanelSection>
      );
    },
  };

export const MUSIC_TOOL_PANELS = [
  aceStepMusicalPanel,
  yueCompositionPanel,
  stableAudioSamplerPanel,
] as const;
