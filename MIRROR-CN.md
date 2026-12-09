# 国内源版本（CN Mirror Fork）

这是 [unslothai/unsloth](https://github.com/unslothai/unsloth) 的国内可用分支：所有安装、依赖、模型下载都默认走中国大陆镜像，不再依赖 GitHub / PyPI / HuggingFace 的直连。

上游本身有一套「检测到境内 + 探测到境外慢才切换镜像」的逻辑（`_mirror_fallback`），但只有在首包测速低于 1 MiB/s 时才生效，首次安装往往还没走到那一步就已经卡死。本分支把镜像变成**默认主路径**，不再探测、不再等测速。

## 替换对照表

| 用途 | 上游 | 本分支 |
| --- | --- | --- |
| PyPI / uv 依赖 | `pypi.org`、`files.pythonhosted.org` | `pypi.tuna.tsinghua.edu.cn`（清华） |
| PyTorch / xformers 轮子 | `download.pytorch.org/whl`、`download-r2.pytorch.org` | `mirrors.nju.edu.cn/pytorch/whl`（南大，目录结构与官方一致） |
| Node 运行时 | `nodejs.org/dist` | `npmmirror.com/mirrors/node` |
| npm 依赖 | `registry.npmjs.org` | `registry.npmmirror.com` |
| uv / python-build-standalone | `releases.astral.sh`、GitHub Release | `gh-proxy.com` + GitHub 原地址 |
| llama.cpp 等预编译包 | `github.com/.../releases/download` | `gh-proxy.com` 前缀 |
| GitHub API / raw | `api.github.com`、`raw.githubusercontent.com` | `gh-proxy.com` 前缀 |
| Rust crates | `crates.io` 稀疏索引 | `rsproxy.cn`（`studio/src-tauri/.cargo/config.toml`） |
| 模型权重 | `huggingface.co` | `hf-mirror.com`（默认），或走 ModelScope |

PyPI 用清华、PyTorch 用南大，是因为这两家的目录层级和官方完全一致：只换域名，包名、文件名、`+cu121` 这类本地版本号都不用改，也不会出现「镜像上找不到某个轮子」的情况。

## 模型下载：两条通道

默认走 `hf-mirror.com`，模型 ID 不用改，`huggingface_hub` 生态原样工作：

```bash
# 安装脚本已经导出，手动装库时需要自己设
export HF_ENDPOINT=https://hf-mirror.com
```

如果某个模型在镜像上缺失、或者魔搭上更全，切 ModelScope：

```bash
export UNSLOTH_MODEL_SOURCE=modelscope   # 需要 pip install modelscope
```

`FastLanguageModel.from_pretrained` / `FastModel.from_pretrained` 会先按仓库 ID 拉取魔搭快照，再把本地路径交给加载器，其余代码不用动。Studio 桌面端本来就有 HuggingFace / ModelScope 的切换开关，默认值也一并改成了 `hf-mirror.com`。

## 开关：想回到上游行为

全部默认开启，逐项可关：

| 环境变量 | 默认 | 作用 |
| --- | --- | --- |
| `UNSLOTH_CN_MIRROR=0` | 开 | 关掉「镜像即主路径」，恢复上游的探测+回退逻辑 |
| `UNSLOTH_MIRROR_FALLBACK=0` | 开 | 整套镜像逻辑关闭，全走境外原地址 |
| `UNSLOTH_GH_PROXY=""` | `https://gh-proxy.com/` | 关闭 GitHub 代理；私有仓库必须关掉，因为 token 不会发给第三方代理 |
| `HF_ENDPOINT=https://huggingface.co` | `https://hf-mirror.com` | 模型下载改回官方 |
| `UNSLOTH_MODEL_SOURCE=` | 空 | 关掉 ModelScope 通道 |
| `UNSLOTH_PYTORCH_MIRROR` / `UNSLOTH_NODE_MIRROR` / `UNSLOTH_NPM_REGISTRY` / `UNSLOTH_UV_WHEEL_MIRROR` | 各镜像 | 单独指定某个源，设了就以你的为准 |

## 改动的文件

- 安装器：`install.sh`、`install.ps1`、`studio/setup.sh`、`studio/setup.ps1`（四份共用的镜像块 + 默认镜像导出 + `HF_ENDPOINT` 默认值）
- 依赖：`pyproject.toml`（xformers 直链）、`studio/.npmrc`、`studio/frontend/.npmrc`、两个 `package-lock.json`、`studio/src-tauri/.cargo/config.toml`
- 模型：`unsloth/_cn_hub.py`（新增）、`unsloth/__init__.py`、`unsloth/models/loader.py`、`studio/backend/utils/hf_endpoint.py`、`studio/frontend/src/lib/hf-endpoint.ts`
- GitHub 资产：`studio/cn_mirror.py`（新增）、`studio/prebuilt_core.py`、`studio/install_node_prebuilt.py`、`studio/install_python_stack.py`

## 已知遗留

`python scripts/verify_cn_mirrors.py` 会扫描全仓，当前 62 处「已知保留」，都有理由：

- `studio/backend/**`、`studio/src-tauri/**`：安装完成后的运行时内部逻辑（ROCm 补丁、内核轮子、Tauri 自更新），改动面大且要重编译 Rust，安装路径不受影响；
- `.pre-commit-config.yaml`、`docker/*.sh`、`scripts/lint_*`：开发者工具与镜像构建，普通用户碰不到；
- `unsloth/save.py`、`unsloth/models/*.py`：生成模型卡时的 README 徽章图片，属于展示不属下载；
- `studio/install_python_stack.py` 的 `github.com/<o>/<r>/archive/<rev>.zip`：只是拿去和 uv 记录的 `direct_url.json` 做比对的键，不发请求，改成代理前缀反而会导致每次安装都判定缓存失效。

其余仍保留上游原样的部分：

- `.github/` 与 `tests/`、`studio/backend/tests/`：CI 与测试断言，改了失真。因此 `tests/studio/test_mirror_fallback.*` 断言的是上游「探测后回退」行为，本分支默认路径下会失败；要跑这些测试请先 `UNSLOTH_CN_MIRROR=0 UNSLOTH_MIRROR_FALLBACK=0`。
- 文档正文里的 `huggingface.co` 链接没有改，它们只是文字说明，不参与下载。
- 模型上传（`push_to_hub`）仍然走官方；镜像站不提供写入。
- 第三方代理（gh-proxy）可用性不由本项目保证，失效时换一个前缀即可：`UNSLOTH_GH_PROXY=https://ghfast.top/`。
## 界面中文化

上游 `zh-CN` 语言包只覆盖了早期页面，「远程与局域网」整页的文案是直接写在组件里的，切中文后仍是英文。本分支把这一页接进了 i18n，并补齐简繁中文：

- 组件：`studio/frontend/src/features/settings/components/` 下的 `remote-access-section.tsx`、`lan-access-section.tsx`、`keyless-api-access-section.tsx`、`cors-origins-section.tsx`、`url-pill.tsx`
- 状态文案：`api/remote-access-state.ts`、`api/lan-access-state.ts` 的提示函数改为可注入翻译器，多带一个可选的 `t` 参数，不传时回退到英文（老调用点与测试不受影响）
- 语言包：`src/i18n/locales/en.ts` 新增 `settings.remoteLan.*` 子树，`zh-CN.ts`、`zh-TW.ts` 同步补齐，占位符与英文一一对应
- 新增 `src/i18n/en-message.ts`：纯英文查表 + 插值，给不能依赖 React 的逻辑模块做默认翻译器

其余页面（图片、视频、模型选择、聊天等约 2800 条文案）仍是上游原样，尚未接入 i18n。
