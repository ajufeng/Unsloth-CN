// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import { isTauri } from "@/lib/api-base";
import { ChevronRightStandardIcon } from "@/lib/chevron-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useSettingsDialogStore } from "../stores/settings-dialog-store";
import { SettingsRow } from "./settings-row";
import { useT } from "@/i18n";

export function CorsOriginsLink() {
  const t = useT();
  if (!isTauri) return null;
  return (
    <SettingsRow
      label={t("settings.access.cors")}
      description={t("settings.access.corsHint")}
    >
      <button
        type="button"
        onClick={() =>
          useSettingsDialogStore
            .getState()
            .openDialog("remote-lan", { scrollTarget: "remote-lan-cors" })
        }
        className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-ui-11 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        {t("settings.access.openInRemoteLan")}
        <HugeiconsIcon icon={ChevronRightStandardIcon} className="size-3" />
      </button>
    </SettingsRow>
  );
}
