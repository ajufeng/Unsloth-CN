// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

import { enMessage } from "../../../i18n/en-message.ts";
import type { TranslationKey } from "../../../i18n/messages.ts";
import type { InterpolationValues } from "../../../i18n/types.ts";
import { isLoopbackHost, normalizeHost } from "../components/agent-command.ts";

/** Pass the locale-aware translator; without one these messages stay English. */
export type MessageTranslator = (
  key: TranslationKey,
  values?: InterpolationValues,
) => string;

export type RemoteAccessState =
  | "off"
  | "starting"
  | "online"
  | "stopping"
  | "error";
export type RemoteAccessOwner = "launch" | "settings" | "colab" | null;
const TRAILING_SLASHES_RE = /\/+$/;

export type RemoteAccessStatus = {
  state: RemoteAccessState;
  url: string | null;
  error: string | null;
  autoStart: boolean;
  defaultAutoStart: boolean;
  // Tool calls and local-command MCP servers on the public URL; off until the owner allows them.
  allowTools: boolean;
  allowMcp: boolean;
  available: boolean;
  managedBy: RemoteAccessOwner;
  canStart: boolean;
  canStop: boolean;
  blockReason: string | null;
  passwordPending: boolean;
  streamingSupported: boolean;
};

export type ApiRemoteAccessStatus = {
  state: RemoteAccessState;
  url?: string | null;
  error?: string | null;
  // biome-ignore lint/style/useNamingConvention: API schema
  auto_start: boolean;
  // biome-ignore lint/style/useNamingConvention: API schema
  default_auto_start: boolean;
  // biome-ignore lint/style/useNamingConvention: API schema
  allow_tools?: boolean;
  // biome-ignore lint/style/useNamingConvention: API schema
  allow_mcp?: boolean;
  available: boolean;
  // biome-ignore lint/style/useNamingConvention: API schema
  managed_by?: RemoteAccessOwner;
  // biome-ignore lint/style/useNamingConvention: API schema
  can_start: boolean;
  // biome-ignore lint/style/useNamingConvention: API schema
  can_stop: boolean;
  // biome-ignore lint/style/useNamingConvention: API schema
  block_reason?: string | null;
  // biome-ignore lint/style/useNamingConvention: API schema
  password_pending?: boolean;
  // biome-ignore lint/style/useNamingConvention: API schema
  streaming_supported: boolean;
};

export function normalizeRemoteAccessStatus(
  status: ApiRemoteAccessStatus,
): RemoteAccessStatus {
  return {
    state: status.state,
    url: status.url ?? null,
    error: status.error ?? null,
    autoStart: status.auto_start,
    defaultAutoStart: status.default_auto_start,
    allowTools: status.allow_tools === true,
    allowMcp: status.allow_mcp === true,
    available: status.available,
    managedBy: status.managed_by ?? null,
    canStart: status.can_start,
    canStop: status.can_stop,
    blockReason: status.block_reason ?? null,
    passwordPending: status.password_pending === true,
    streamingSupported: status.streaming_supported,
  };
}

export function remoteAccessPollDelay(
  status: RemoteAccessStatus | null,
): number {
  return status?.state === "starting" || status?.state === "stopping"
    ? 1000
    : 5000;
}

function isLoopbackOrigin(origin: string): boolean {
  try {
    return isLoopbackHost(normalizeHost(new URL(origin).hostname));
  } catch {
    return false;
  }
}

export function remoteApiOrigin(
  remoteUrl: string | null,
  localOrigin: string,
  lanUrls: string[] = [],
): string {
  const lanUrl = isLoopbackOrigin(localOrigin) ? lanUrls[0] : undefined;
  return remoteUrl ?? lanUrl ?? localOrigin;
}

export function remoteAccessAutoStartReadOnly(
  status: RemoteAccessStatus | null,
): boolean {
  return (
    status === null ||
    status.managedBy === "colab" ||
    status.blockReason === "colab"
  );
}

export function remoteAccessStopDisconnectsOrigin(
  remoteUrl: string | null,
  browserOrigin: string,
): boolean {
  return (
    remoteUrl?.replace(TRAILING_SLASHES_RE, "") ===
    browserOrigin.replace(TRAILING_SLASHES_RE, "")
  );
}

// After a self-stop, polls reporting "stopping" must not overwrite the terminal off; one that can
// still stop the connector means teardown was abandoned, so polls lead again.
export function remoteAccessSelfStopPoll(
  next: RemoteAccessStatus,
  expectingDisconnect: boolean,
): { expectingDisconnect: boolean; apply: boolean } {
  if (!expectingDisconnect || next.canStop) {
    return { expectingDisconnect: false, apply: true };
  }
  return { expectingDisconnect: true, apply: next.state !== "stopping" };
}

export function remoteAccessErrorMessage(
  error: string | null | undefined,
  t: MessageTranslator = enMessage,
): string | null {
  switch (error) {
    case null:
    case undefined:
      return null;
    case "cloudflared is unavailable":
      return t("settings.remoteLan.remote.error.cloudflaredUnavailable");
    case "cloudflared did not produce a URL":
      return t("settings.remoteLan.remote.error.noUrl");
    case "Cloudflare rate limited the request":
      return t("settings.remoteLan.remote.error.rateLimited");
    case "cloudflared did not register a connection":
      return t("settings.remoteLan.remote.error.noConnection");
    case "Cloudflare URL was not reachable":
      return t("settings.remoteLan.remote.error.urlUnreachable");
    case "cloudflared exited":
      return t("settings.remoteLan.remote.error.exited");
    case "cloudflared could not be stopped":
      return t("settings.remoteLan.remote.error.couldNotStop");
    default:
      return error;
  }
}

export function remoteAccessBlockMessage(
  reason: string | null,
  isDesktop: boolean,
  t: MessageTranslator = enMessage,
): string | null {
  switch (reason) {
    case "server_starting":
      return t("settings.remoteLan.remote.block.serverStarting");
    case "admin_password_change_required":
      return isDesktop
        ? t("settings.remoteLan.remote.block.passwordDesktop")
        : t("settings.remoteLan.remote.block.passwordWeb");
    case "explicitly_disabled":
      return t("settings.remoteLan.remote.block.explicitlyDisabled");
    case "launch_managed":
      return t("settings.remoteLan.remote.block.launchManaged");
    case "colab_managed":
      return t("settings.remoteLan.remote.block.colabManaged");
    case "colab":
      return t("settings.remoteLan.remote.block.colab");
    default:
      return null;
  }
}
