// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import { useEffect, useState } from "react";

import { ModelLoadDescription } from "@/features/chat";
import { MODEL_LOAD_TOAST_CLASSNAMES } from "@/features/chat/components/model-load-status";
import { formatBytes, type StagedDownloadProgress } from "@/features/hub";
import {
  createPickToast,
  type PickToast,
  type PickToastPhase,
  type PickToastProgress,
} from "@/lib/diffusion-pick-toast";
import { translate } from "@/i18n";

function describePick(phase: PickToastPhase, progress: PickToastProgress | null, modelName?: string) {
  if (phase === "downloading") {
    return (
      <ModelLoadDescription
        title={modelName ? translate("diffusionPick.page.downloading_name", { name: modelName }) : translate("diffusionPick.page.downloading_model")}
        message={translate("diffusionPick.page.the_model_loads_once_its_files_are_downloaded")}
        progressPercent={
          progress ? (progress.downloadedBytes / progress.totalBytes) * 100 : null
        }
        progressLabel={
          progress
            ? `${formatBytes(progress.downloadedBytes)} of ${formatBytes(progress.totalBytes)}`
            : null
        }
      />
    );
  }
  if (phase === "queued") {
    return (
      <ModelLoadDescription
        title={modelName ? translate("diffusionPick.page.download_queued_name", { name: modelName }) : translate("diffusionPick.page.download_queued")}
        message={translate("diffusionPick.page.it_starts_once_the_current_download_finishes")}
      />
    );
  }
  if (phase === "waiting") {
    return (
      <ModelLoadDescription
        title={modelName ? translate("diffusionPick.page.downloaded_name", { name: modelName }) : translate("diffusionPick.page.model_downloaded")}
        message={translate("diffusionPick.page.it_loads_once_the_other_downloads_finish")}
      />
    );
  }
  if (phase === "ready") {
    return (
      <ModelLoadDescription
        title={modelName ? translate("diffusionPick.page.downloaded_name", { name: modelName }) : translate("diffusionPick.page.model_downloaded")}
        message={translate("diffusionPick.page.it_loads_when_you_return_to_this_page")}
      />
    );
  }
  return (
    <ModelLoadDescription
      title={modelName ? translate("diffusionPick.page.preparing_name_download", { name: modelName }) : translate("diffusionPick.page.preparing_download")}
      message={translate("diffusionPick.page.checking_which_files_this_model_needs")}
    />
  );
}

export function useDiffusionPickToast(): PickToast {
  const [pickToast] = useState(() =>
    createPickToast({ describe: describePick, classNames: MODEL_LOAD_TOAST_CLASSNAMES }),
  );
  useEffect(() => () => pickToast.dismissAll(), [pickToast]);
  return pickToast;
}

/** Separate because staging is initialized after the pick toast. */
export function usePickToastProgress(
  pickToast: PickToast,
  progress: StagedDownloadProgress | null,
): void {
  useEffect(() => {
    pickToast.progress(progress);
  }, [pickToast, progress]);
}
