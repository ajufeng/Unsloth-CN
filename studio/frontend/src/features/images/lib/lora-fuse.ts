// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import { resolvedSelectValue, type ResolvedControl } from "../../../lib/resolved-precision.ts";
import type { TranslationKey } from "@/i18n";

/** Per-load "Merge LoRA for speed" choice; auto follows UNSLOTH_DIFFUSION_LORA_FUSE, else off. */
export const LORA_FUSE_CHOICES = ["auto", "on", "off"] as const;
export type LoraFuseChoice = (typeof LORA_FUSE_CHOICES)[number];

export const LORA_FUSE_CONTROL_LABEL_KEY = "images.page.loraFuseControl";

export const LORA_FUSE_OPTIONS: [LoraFuseChoice, TranslationKey][] = [
  ["auto", "images.page.loraFuseAuto"],
  ["on", "images.page.loraFuseOn"],
  ["off", "images.page.loraFuseOff"],
];

export const LORA_FUSE_CONTROL_HINT_KEY: TranslationKey = "images.page.loraFuseHint";

/** Null leaves the select alone (older backend, sd.cpp, MLX). */
export function loraFuseSelection(
  resolved: ResolvedControl | undefined | null,
): LoraFuseChoice | null {
  return resolvedSelectValue(resolved, (v) => {
    const text = v.trim().toLowerCase();
    return LORA_FUSE_CHOICES.find((o) => o === text) ?? null;
  });
}

/** Loaded build row for the backend's `lora_fuse` status: whether the attached LoRA set is folded into the weights. */
// Folding rounds the merged weights once to the denoiser's dtype, so the output is close to, not bit for bit, the
// unfused one.
const LORA_FUSE_LABELS: Record<string, { label: TranslationKey; detail: TranslationKey }> = {
  fused: {
    label: "images.page.loraFuseFused",
    detail: "images.page.loraFuseFusedDetail",
  },
  baked: {
    label: "images.page.loraFuseBaked",
    detail: "images.page.loraFuseBakedDetail",
  },
  side_branch: {
    label: "images.page.loraFuseSideBranch",
    detail: "images.page.loraFuseSideBranchDetail",
  },
  pending: {
    label: "images.page.loraFusePending",
    detail: "images.page.loraFusePendingDetail",
  },
  disabled: {
    label: "images.page.loraFuseDisabled",
    detail: "images.page.loraFuseDisabledDetail",
  },
  bit_exact: {
    label: "images.page.loraFuseBitExact",
    detail: "images.page.loraFuseBitExactDetail",
  },
  offload: {
    label: "images.page.loraFuseOffload",
    detail: "images.page.loraFuseOffloadDetail",
  },
  quantized: {
    label: "images.page.loraFuseQuantized",
    detail: "images.page.loraFuseQuantizedDetail",
  },
  unsupported: {
    label: "images.page.loraFuseUnsupported",
    detail: "images.page.loraFuseUnsupportedDetail",
  },
};

export function loraFuseLabel(
  status: string | null | undefined,
): { label: TranslationKey; detail: TranslationKey } | null {
  if (!status) return null;
  return LORA_FUSE_LABELS[status] ?? null;
}
