#!/usr/bin/env python3
"""Scan the tree for download URLs that still point at an overseas host.

Runtime code only: ``tests/``, ``studio/backend/tests/``, ``.github/`` and Markdown are
skipped, because those legitimately mention the upstream hosts (assertions, CI, prose).

Usage:
    python scripts/verify_cn_mirrors.py            # report + non-zero exit on a finding
    python scripts/verify_cn_mirrors.py --all      # include tests and docs
"""

from __future__ import annotations

import argparse
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# host -> the domestic replacement, so the report can say what was expected
FOREIGN = {
    "pypi.org": "pypi.tuna.tsinghua.edu.cn",
    "files.pythonhosted.org": "pypi.tuna.tsinghua.edu.cn",
    "download.pytorch.org": "mirrors.nju.edu.cn/pytorch/whl",
    "download-r2.pytorch.org": "mirrors.nju.edu.cn/pytorch/whl",
    "registry.npmjs.org": "registry.npmmirror.com",
    "nodejs.org": "npmmirror.com/mirrors/node",
    "releases.astral.sh": "gh-proxy.com",
    "github.com": "gh-proxy.com",
    # api.github.com is not listed: every API call in the installers goes through
    # prebuilt_core.download_bytes, which prefixes the proxy itself (cn_mirror.proxied),
    # so leaving the API host in the source is correct.
    "raw.githubusercontent.com": "gh-proxy.com",
    "objects.githubusercontent.com": "gh-proxy.com",
    "huggingface.co": "hf-mirror.com",
    "crates.io": "rsproxy.cn",
}

# a URL already behind the proxy carries github.com in its path, which is fine
PROXIED = re.compile(r"https?://[^\s\"'<>]*gh-proxy\.com/[^\s\"'<>]*$", re.IGNORECASE)
URL = re.compile(r"https?://[A-Za-z0-9._-]+[^\s\"'`<>)\]]*")

# Per-host predicates: only actual fetch targets count. A doc link to a GitHub page or an
# issue thread is not a download and must not fail the scan.
GITHUB_DOWNLOAD = re.compile(r"github\.com/[^/\s]+/[^/\s]+/(releases|archive|raw)/", re.IGNORECASE)
GITHUB_DL_ASSET = re.compile(r"github\.com/[^/\s]+/[^/\s]+/releases/(download|latest)", re.IGNORECASE)
PYPI_INDEX = re.compile(r"pypi\.org/(simple|pypi)/", re.IGNORECASE)

# Deliberately left on the upstream host. Each entry is a path prefix plus why.
# A finding outside this list is a regression and fails the run.
KNOWN_LEFTOVER = {
    ".pre-commit-config.yaml": "dev-only git hooks; pre-commit clones them itself",
    "docker/": "maintainer-side image builds, not the user install path",
    "scripts/lint_risky_loaders.py": "linter rule data, never fetched",
    "studio/backend/": "runtime internals behind the installer; reachable only after install",
    "studio/src-tauri/": "Tauri updater + bundler, needs a Rust rebuild to change",
    "studio/frontend/src/": "UI link rendering, not a download",
    "unsloth/save.py": "README badge image in generated model cards",
    "unsloth/models/": "README badge image in generated model cards",
}


def known(rel: str) -> str | None:
    norm = rel.replace(os.sep, "/")
    for prefix, why in KNOWN_LEFTOVER.items():
        if norm.startswith(prefix):
            return why
    return None


# (file, url substring) pairs that look like downloads but are not.
KNOWN_LINE_ALLOW = {
    ("studio/install_python_stack.py", "/archive/"):
        "identity key compared against uv's direct_url.json, never fetched",
}


def known_line(rel: str, url: str) -> bool:
    norm = rel.replace(os.sep, "/")
    return any(norm == f and marker in url for f, marker in KNOWN_LINE_ALLOW)


def is_download(url: str) -> bool:
    low = url.lower()
    if "gh-proxy.com" in low:
        return False
    if "github.com" in low:
        return bool(GITHUB_DOWNLOAD.search(url))
    if "pypi.org" in low:
        return bool(PYPI_INDEX.search(url))
    if "nodejs.org" in low:
        return "/dist/" in low or "/download/" in low
    if "huggingface.co" in low:
        # a bare model page in a message is not a download; only real hub endpoints are
        return bool(re.search(r"huggingface\.co/(api/|[^/\s]+/[^/\s]+/resolve/)", low))
    return True  # api.github.com, raw.githubusercontent.com, torch, npm, astral, crates

SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", "target", ".mypy_cache", ".pytest_cache", "dist"}
SKIP_TREES = (".github",)
SKIP_ANY_DIR = {"tests", "test"}
EXTS = {".py", ".sh", ".ps1", ".psm1", ".bat", ".cmd", ".toml", ".cfg", ".ini", ".json",
        ".json5", ".yml", ".yaml", ".js", ".cjs", ".mjs", ".ts", ".tsx", ".jsx", ".vue",
        ".rs", ".nsi", ".in", ".html", ".css"}


def skipped(rel: str, include_all: bool) -> bool:
    if include_all:
        return False
    norm = rel.replace(os.sep, "/")
    if norm.endswith(".md"):
        return True
    if any(norm == tree or norm.startswith(tree + "/") for tree in SKIP_TREES):
        return True
    return any(part in SKIP_ANY_DIR for part in norm.split("/")[:-1])


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--all", action="store_true", help="also scan tests, CI and docs")
    args = parser.parse_args()

    findings: list[tuple[str, int, str, str]] = []
    leftovers: list[tuple[str, int, str, str]] = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if os.path.splitext(name)[1].lower() not in EXTS:
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, ROOT)
            if skipped(rel, args.all):
                continue
            try:
                text = open(path, encoding="utf-8").read()
            except (OSError, UnicodeDecodeError):
                continue
            for lineno, line in enumerate(text.splitlines(), 1):
                for match in URL.finditer(line):
                    url = match.group(0)
                    host = re.match(r"https?://([A-Za-z0-9._-]+)", url).group(1).lower()
                    if host not in FOREIGN or not is_download(url) or known_line(rel, url):
                        continue
                    bucket = leftovers if known(rel) else findings
                    bucket.append((rel, lineno, host, FOREIGN[host]))

    for rel, lineno, host, want in leftovers:
        print(f"known  {rel}:{lineno}: {host} (kept upstream)")
    if leftovers:
        print(f"\n{len(leftovers)} known leftover(s), see KNOWN_LEFTOVER in this script.\n")

    for rel, lineno, host, want in findings:
        print(f"FAIL   {rel}:{lineno}: {host} -> {want}")

    if findings:
        print(f"\n{len(findings)} overseas download URL(s) left.")
        return 1
    print("OK: no unaccounted overseas download URLs.")
    return 0


if __name__ == "__main__":
    sys.exit(main())