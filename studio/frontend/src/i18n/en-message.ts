// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import type { InterpolationValues } from "./types.ts";
import { en } from "./locales/en.ts";

const PLACEHOLDER_PATTERN = /\{([a-zA-Z0-9_]+)\}/g;

function readMessage(tree: unknown, key: string): string | undefined {
  let cursor: unknown = tree;
  for (const segment of key.split(".")) {
    if (
      cursor === null ||
      typeof cursor !== "object" ||
      !Object.prototype.hasOwnProperty.call(cursor, segment)
    ) {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  return typeof cursor === "string" ? cursor : undefined;
}

/**
 * English text for a message key, interpolated.
 *
 * For logic modules that hand back user-facing sentences but must not pull in the i18n runtime
 * (it reaches React and the locale store), and for callers that pass no translator of their own.
 */
export function enMessage(key: string, values?: InterpolationValues): string {
  const template = readMessage(en, key);
  if (template === undefined) {
    return key;
  }
  if (!values) {
    return template;
  }
  return template.replace(PLACEHOLDER_PATTERN, (match, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(values, name)) {
      return match;
    }
    const value = values[name];
    return value === null || value === undefined ? "" : String(value);
  });
}