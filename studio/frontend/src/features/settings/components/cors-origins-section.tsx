// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  type CorsOriginsChange,
  type CorsOriginsSettings,
  changeCorsOrigins,
  loadCorsOrigins,
  onCorsOriginsChanged,
} from "@/features/settings/api/cors-origins";
import { useT } from "@/i18n";
import { Cancel01Icon, Globe02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useEffect, useState } from "react";
import { SettingsRow } from "./settings-row";

function OriginRow({
  origin,
  children,
}: {
  origin: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <code className="min-w-0 truncate text-xs text-foreground">{origin}</code>
      {children}
    </div>
  );
}

export function CorsOriginsSection() {
  const t = useT();
  const [settings, setSettings] = useState<CorsOriginsSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState("");

  const refresh = useCallback(() => {
    loadCorsOrigins()
      .then((next) => {
        setSettings(next);
        setError(null);
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : t("settings.remoteLan.cors.loadError"),
        );
      });
  }, [t]);

  useEffect(() => {
    refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    const stopListening = onCorsOriginsChanged(refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
      stopListening();
    };
  }, [refresh]);

  const save = async (change: CorsOriginsChange) => {
    setSaving(true);
    setError(null);
    try {
      setSettings(await changeCorsOrigins(change));
      return true;
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("settings.remoteLan.cors.saveError"),
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  if (settings === null) {
    return error ? (
      <p className="text-xs leading-snug text-destructive">{error}</p>
    ) : null;
  }
  if (!settings.restricted) return null;

  const allow = (origin: string) => save({ add: [origin] });
  const submitDraft = async () => {
    const value = draft.trim();
    if (!value) return;
    if (settings.origins.includes(value)) {
      setDraft("");
      return;
    }
    if (await allow(value)) setDraft("");
  };

  return (
    <section
      data-settings-label={t("settings.remoteLan.cors.label")}
      className="overflow-hidden rounded-xl border border-border/70"
    >
      <div className="flex items-start justify-between gap-4 bg-muted/30 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center icon-disc">
            <HugeiconsIcon
              icon={Globe02Icon}
              className="size-4 text-foreground"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="settings-heading text-base font-semibold font-heading">
              {t("settings.remoteLan.cors.title")}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("settings.remoteLan.cors.description")}
            </p>
          </div>
        </div>
      </div>

      {error ? (
        <p className="border-t border-border/60 px-4 py-2.5 text-xs leading-snug text-destructive">
          {error}
        </p>
      ) : null}

      {settings.blocked.length > 0 ? (
        <div className="border-t border-border/60 bg-amber-500/5 px-4 py-3">
          <p className="text-sm font-medium text-foreground">
            {t("settings.remoteLan.cors.blockedTitle")}
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t("settings.remoteLan.cors.blockedDescription")}
          </p>
          <div className="mt-1 divide-y divide-border/50">
            {settings.blocked.map(({ origin }) => (
              <OriginRow key={origin} origin={origin}>
                <Button
                  size="sm"
                  variant="dark"
                  disabled={saving}
                  onClick={() => void allow(origin)}
                >
                  {t("settings.remoteLan.cors.allow")}
                </Button>
              </OriginRow>
            ))}
          </div>
        </div>
      ) : null}

      <div className="border-t border-border/60 px-4 py-3">
        <p className="text-sm font-medium text-foreground">
          {t("settings.remoteLan.cors.allowedTitle")}
        </p>
        {settings.origins.length === 0 && settings.envOrigins.length === 0 ? (
          <p className="pt-0.5 text-xs text-muted-foreground leading-relaxed">
            {t("settings.remoteLan.cors.empty")}
          </p>
        ) : (
          <div className="divide-y divide-border/50">
            {settings.envOrigins.map((origin) => (
              <OriginRow key={`env-${origin}`} origin={origin}>
                <Badge variant="secondary">
                  {t("settings.remoteLan.cors.setByEnv")}
                </Badge>
              </OriginRow>
            ))}
            {settings.origins.map((origin) => (
              <OriginRow key={origin} origin={origin}>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  disabled={saving}
                  aria-label={t("settings.remoteLan.cors.remove", { origin })}
                  onClick={() => void save({ remove: [origin] })}
                >
                  <HugeiconsIcon icon={Cancel01Icon} />
                </Button>
              </OriginRow>
            ))}
          </div>
        )}
        <form
          className="flex items-center gap-2 pt-2"
          onSubmit={(event) => {
            event.preventDefault();
            void submitDraft();
          }}
        >
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("settings.remoteLan.cors.placeholder")}
            aria-label={t("settings.remoteLan.cors.addressAria")}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={saving}
          />
          <Button
            type="submit"
            size="sm"
            variant="dark"
            disabled={saving || draft.trim() === ""}
          >
            {t("settings.remoteLan.cors.add")}
          </Button>
        </form>
      </div>

      <div className="border-t border-border/60 px-4 py-1">
        <SettingsRow
          label={t("settings.remoteLan.cors.anyPage")}
          description={
            settings.envAllowLoopback
              ? t("settings.remoteLan.cors.loopbackOn")
              : t("settings.remoteLan.cors.loopbackOff")
          }
        >
          <Switch
            checked={settings.allowLoopback || settings.envAllowLoopback}
            disabled={saving || settings.envAllowLoopback}
            onCheckedChange={(on) => void save({ allowLoopback: on })}
            aria-label={t("settings.remoteLan.cors.anyPage")}
          />
        </SettingsRow>
      </div>
    </section>
  );
}
