# Copyright 2023-present Daniel Han-Chen & the Unsloth team. All rights reserved.
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#     http://www.apache.org/licenses/LICENSE-2.0
#
# CN fork: mainland-China download defaults for model weights.
#
# Two opt-outs, both env-driven, both with the upstream behaviour still reachable:
#
#   HF_ENDPOINT              huggingface_hub reads this once, at import. Defaulted to
#                            https://hf-mirror.com here, before anything imports the hub.
#                            Set it (to https://huggingface.co or anything else) to override.
#   UNSLOTH_MODEL_SOURCE     "modelscope" resolves a repo id through the ModelScope hub
#                            instead, and hands the local snapshot path to the loader.
#                            Unset/anything else keeps the Hugging Face path.
#
# Offline runs are untouched: HF_HUB_OFFLINE still wins, because huggingface_hub only
# consults HF_ENDPOINT when it actually needs the network.

import os
import threading

DEFAULT_HF_ENDPOINT = "https://hf-mirror.com"
_MODELSCOPE_SOURCE = "modelscope"

_lock = threading.Lock()
_resolved = {}  # (repo_id, revision) -> local snapshot path


def apply_endpoint_default():
    """Point huggingface_hub at the mainland mirror unless the user already chose an endpoint."""
    if not os.environ.get("HF_ENDPOINT", "").strip():
        os.environ["HF_ENDPOINT"] = DEFAULT_HF_ENDPOINT


def model_source():
    return (os.environ.get("UNSLOTH_MODEL_SOURCE") or "").strip().lower()


def maybe_localize_model_source(model_name, revision = None, token = None):
    """Return a local path when UNSLOTH_MODEL_SOURCE=modelscope, else the name untouched.

    A repo id that is already a local path, or any source other than ModelScope, is returned
    verbatim so the caller keeps its normal code path.
    """
    if model_source() != _MODELSCOPE_SOURCE:
        return model_name
    if not isinstance(model_name, str) or not model_name.strip():
        return model_name
    if os.path.isdir(model_name) or os.path.isfile(model_name):
        return model_name

    key = (model_name, revision)
    with _lock:
        cached = _resolved.get(key)
    if cached and os.path.isdir(cached):
        return cached

    try:
        from modelscope import snapshot_download  # noqa: WPS433 (optional dependency)
    except ImportError as exc:  # pragma: no cover - depends on the environment
        raise ImportError(
            "UNSLOTH_MODEL_SOURCE=modelscope needs the modelscope package: pip install modelscope"
        ) from exc

    kwargs = {}
    if revision:
        kwargs["revision"] = revision
    try:
        path = snapshot_download(model_name, **kwargs)
    except TypeError:
        # Older modelscope takes use_auth_token instead of token; neither is required to download.
        path = snapshot_download(model_name)

    with _lock:
        _resolved[key] = path
    return path


apply_endpoint_default()