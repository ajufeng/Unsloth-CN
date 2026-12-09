# SPDX-License-Identifier: AGPL-3.0-only
# Copyright 2026-present the Unsloth AI Inc. team. All rights reserved. See /studio/LICENSE.AGPL-3.0

"""Route GitHub downloads through a mainland-China proxy (CN fork).

Every Studio installer pulls its prebuilt binaries from GitHub Releases, plus a little
release metadata from api.github.com and raw.githubusercontent.com. None of those hosts is
usable from mainland China for most users, so the URL is prefixed with a proxy that is.

The rewrite happens at the download primitives (`download_bytes` / `download_file`) rather
than at URL construction, so it covers release assets resolved from the GitHub API and from
the web metadata scrape alike, and it applies to already-absolute URLs only.

    UNSLOTH_GH_PROXY     prefix to prepend (default https://gh-proxy.com/)
                         "" / "off" / "none" talks to GitHub directly

Auth headers are computed from the original URL by the caller; after the rewrite the host is
the proxy, so a GitHub token is never sent to it. Private repositories therefore need
UNSLOTH_GH_PROXY="" and a working direct connection.
"""

from __future__ import annotations

import os
from urllib.parse import urlsplit

DEFAULT_GH_PROXY = "https://gh-proxy.com/"

# Hosts the proxy is known to serve. Anything else is returned untouched.
_GITHUB_HOSTS = frozenset(
    {
        "github.com",
        "api.github.com",
        "codeload.github.com",
        "raw.githubusercontent.com",
        "objects.githubusercontent.com",
        "gist.githubusercontent.com",
        "gist.github.com",
    }
)

_OFF = {"", "0", "off", "none", "no", "false"}


def gh_proxy() -> str:
    """The configured prefix, normalized to end with '/', or '' when disabled."""
    raw = os.environ.get("UNSLOTH_GH_PROXY")
    if raw is None:
        return DEFAULT_GH_PROXY
    value = raw.strip()
    if value.lower() in _OFF:
        return ""
    return value if value.endswith("/") and "://" in value else value.rstrip("/") + "/"


def proxied(url: str) -> str:
    """Return `url` behind the GitHub proxy, or unchanged when it is not a GitHub URL."""
    if not url:
        return url
    prefix = gh_proxy()
    if not prefix or url.startswith(prefix):
        return url
    try:
        parts = urlsplit(url)
    except ValueError:
        return url
    if parts.scheme not in ("http", "https") or (parts.hostname or "") not in _GITHUB_HOSTS:
        return url
    return prefix + url