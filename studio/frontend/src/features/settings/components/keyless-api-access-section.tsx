// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { usePlatformStore } from "@/config/env";
import {
  type KeylessApiAccessScope,
  type KeylessApiAccessSettings,
  loadKeylessApiAccess,
  updateKeylessApiAccess,
} from "@/features/settings/api/keyless-api-access";
import { useT } from "@/i18n";
import type { TranslationKey } from "@/i18n";
import { useCallback, useEffect, useState } from "react";
import { SettingsRow } from "./settings-row";
import { SettingsSection } from "./settings-section";

type PendingGrant = Exclude<KeylessApiAccessScope, "off"> | "tools";

function activeExposureWarningKey(
  exposure: KeylessApiAccessSettings["exposure"],
): TranslationKey | null {
  if (exposure === "public_url") {
    return "settings.remoteLan.keyless.exposurePublic";
  }
  if (exposure === "colab") {
    return "settings.remoteLan.keyless.exposureColab";
  }
  return null;
}

const CONFIRM_COPY: Record<
  PendingGrant,
  {
    title: TranslationKey;
    body: TranslationKey;
    action: TranslationKey;
  }
> = {
  inference: {
    title: "settings.remoteLan.keyless.confirmInferenceTitle",
    body: "settings.remoteLan.keyless.confirmInferenceBody",
    action: "settings.remoteLan.keyless.confirmInferenceAction",
  },
  full: {
    title: "settings.remoteLan.keyless.confirmFullTitle",
    body: "settings.remoteLan.keyless.confirmFullBody",
    action: "settings.remoteLan.keyless.confirmFullAction",
  },
  tools: {
    title: "settings.remoteLan.keyless.confirmToolsTitle",
    body: "settings.remoteLan.keyless.confirmToolsBody",
    action: "settings.remoteLan.keyless.confirmToolsAction",
  },
};

export function KeylessApiAccessSection({
  onSettingsChange,
}: {
  onSettingsChange?: (settings: {
    scope: KeylessApiAccessScope;
    tools: boolean;
    exposure: KeylessApiAccessSettings["exposure"];
  }) => void;
}) {
  const t = useT();
  const cloudflareUrl = usePlatformStore((state) => state.cloudflareUrl);
  const [settings, setSettings] = useState<KeylessApiAccessSettings | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<PendingGrant | null>(null);
  // the examples follow what the server admits, not the saved choice
  const notify = useCallback(
    (next: KeylessApiAccessSettings) =>
      onSettingsChange?.({
        scope: next.suspendedByAccounts ? "off" : next.scope,
        tools: next.tools,
        exposure: next.exposure,
      }),
    [onSettingsChange],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: cloudflareUrl is a trigger, not an input -- exposure is recomputed by the backend when a tunnel appears or goes away
  useEffect(() => {
    let cancelled = false;
    loadKeylessApiAccess()
      .then((next) => {
        if (!cancelled) {
          setSettings(next);
          setError(null);
          notify(next);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : t("settings.remoteLan.keyless.loadError"),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cloudflareUrl, notify]);

  const save = async (next: KeylessApiAccessScope, tools?: boolean) => {
    setSaving(true);
    setError(null);
    try {
      const saved = await updateKeylessApiAccess(next, tools);
      setSettings(saved);
      notify(saved);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("settings.remoteLan.keyless.saveError"),
      );
    } finally {
      setSaving(false);
      setPending(null);
    }
  };

  // re-read who the dialog names, held busy so no second click lands during the round trip
  const confirm = async (confirmAs: PendingGrant) => {
    setSaving(true);
    try {
      const refreshed = await loadKeylessApiAccess();
      setSettings(refreshed);
      notify(refreshed);
    } catch {
      // keep the exposure already on screen; the dialog still states the scope
    } finally {
      setSaving(false);
    }
    setPending(confirmAs);
  };

  const scope = settings?.scope ?? "off";
  const tools = settings?.tools === true;
  const busy = settings === null || saving;

  const request = (next: KeylessApiAccessScope, confirmAs: PendingGrant) => {
    if (next === "off" || scope === "full") {
      void save(next);
      return;
    }
    void confirm(confirmAs);
  };

  const requestTools = (on: boolean) => {
    if (!on) {
      void save(scope, false);
      return;
    }
    void confirm("tools");
  };

  const applyPending = () => {
    if (pending === "tools") {
      void save(scope, true);
      return;
    }
    if (pending) {
      void save(pending);
    }
  };

  const exposureWarningKey = activeExposureWarningKey(settings?.exposure ?? null);
  const exposureWarning = exposureWarningKey ? t(exposureWarningKey) : "";

  return (
    <SettingsSection
      title={t("settings.remoteLan.keyless.title")}
      description={t("settings.remoteLan.keyless.description")}
    >
      {settings?.suspendedByAccounts ? (
        <p className="py-1.5 text-xs leading-snug text-muted-foreground">
          {t("settings.remoteLan.keyless.suspended")}
        </p>
      ) : null}

      {error ? (
        <p className="py-1.5 text-xs leading-snug text-destructive">{error}</p>
      ) : null}

      <SettingsRow
        label={t("settings.remoteLan.keyless.chatInference")}
        description={t("settings.remoteLan.keyless.chatInferenceDescription")}
      >
        <Switch
          checked={scope !== "off"}
          disabled={busy}
          onCheckedChange={(on) =>
            request(on ? "inference" : "off", "inference")
          }
          aria-label={t("settings.remoteLan.keyless.chatInference")}
        />
      </SettingsRow>

      <SettingsRow
        label={t("settings.remoteLan.keyless.everythingElse")}
        description={t(
          "settings.remoteLan.keyless.everythingElseDescription",
        )}
      >
        <Switch
          checked={scope === "full"}
          disabled={busy}
          onCheckedChange={(on) => request(on ? "full" : "inference", "full")}
          aria-label={t("settings.remoteLan.keyless.everythingElse")}
        />
      </SettingsRow>

      <SettingsRow
        label={t("settings.remoteLan.keyless.allowTools")}
        description={t("settings.remoteLan.keyless.allowToolsDescription")}
      >
        <Switch
          checked={tools}
          disabled={busy || scope === "off"}
          onCheckedChange={requestTools}
          aria-label={t("settings.remoteLan.keyless.allowTools")}
        />
      </SettingsRow>

      <Dialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pending ? t(CONFIRM_COPY[pending].title) : ""}
            </DialogTitle>
            <DialogDescription>
              {pending
                ? t(CONFIRM_COPY[pending].body, {
                    warning: exposureWarning,
                  })
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              {t("settings.remoteLan.keyless.cancel")}
            </Button>
            <Button
              variant={
                pending === "full" || pending === "tools"
                  ? "destructive"
                  : "dark"
              }
              disabled={saving}
              onClick={applyPending}
            >
              {pending ? t(CONFIRM_COPY[pending].action) : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
