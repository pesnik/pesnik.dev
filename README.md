# pesnik.dev

Personal portfolio website — a single-page landing for **pesnik**, a Data Engineer & entrepreneur from Bangladesh.

Features a terminal-themed interactive chat TUI that doubles as a portfolio browser. Live at [pesnik.dev](https://pesnik.dev).

## About

- **Role**: Data Engineer
- **Location**: Bangladesh 🇧🇩
- **Spirit animal**: 🦫 The Beaver
- **Stack**: Rust, Zig, Go, Python
- **Building**: Blink (AI assistant for Banglalink's employees) and Fleet (tracks coding agents and their account limits)

## Projects

| Project | Language | Description |
|---------|----------|-------------|
| Blink | Python/TypeScript | AI assistant for Banglalink's employees (internal, no public repo) |
| Fleet | Rust | Tracks coding agents and their account limits |
| Spotlight Search | Rust | Windows file/application launcher |
| Superset Playground | Python/Docker/K8s | Apache Superset deep-dive |
| AoC in Zig | Zig | Advent of Code solutions |
| MorseChat | Android/Kotlin | Morse-code real-time chat |
| Gin Repertoire | Go | Gin framework collection |

## Ventures

- **PlugNest** — Go plugin ecosystem
- **একের ভিতর সব** — STEM EdTech platform

## Terminal TUI Chat

The hero section features an interactive terminal. Type commands or ask anything:

```
~ whoami           — identity
~ ls               — root directory
~ ls projects      — projects
~ ls ventures      — ventures
~ cat whoami.json  — identity as JSON
~ help             — all commands
```

The chat supports markdown rendering (`**bold**`, `` `code` ``, fenced code blocks, links). It runs a fine-tuned model in the visitor's browser with WebLLM. Until that model has loaded, or if the browser can't run it, questions go through a Cloudflare Worker to an LLM gateway.

## Architecture

```
index.html  ──→  fine-tuned model in the browser (WebLLM, needs WebGPU)
     │
     └── fallback ──→  worker.js (/api/chat)  ──→  LLM gateway
                              │
                    Cloudflare Workers + Assets
```

The gateway's address stays private in the Worker secret `GATEWAY_URL` (the full chat completions URL). If the gateway requires a key, set `GATEWAY_API_KEY` too. Without `GATEWAY_URL`, only the in-browser model answers.

The WebLLM version in `index.html` is pinned because it has to match the engine file in `WEBGPU.modelLib`. Update both together.

## Stack

- Static single `index.html` (no build step)
- Cloudflare Workers for the chat proxy
- Cloudflare Pages Assets for static serving

## Custom AI Agent

Fine-tune a TinyLlama 1.1B model on your portfolio so the terminal chat runs a custom model instead of OpenRouter.

### Pipeline

```
scripts/prepare_dataset.py   →   data/train.jsonl
scripts/train_tinyllama.py   →   pesnik-tinyllama-lora/ (LoRA adapters)
scripts/train_tinyllama.ipynb     ← Colab notebook (one-click)
```

### Usage

```bash
# 1. Build training data from portfolio content
python scripts/prepare_dataset.py --output data/train.jsonl

# 2. Upload to Colab and run the notebook, OR run locally:
python scripts/train_tinyllama.py --dataset data/train.jsonl

# 3. Push to HuggingFace Hub
python scripts/train_tinyllama.py --hf-token YOUR_TOKEN --push-to-hub
```

Training runs on Colab free T4 (~20 min, $0). Uses QLoRA (4-bit) with LoRA rank 32. Produces LoRA adapters (~6MB) that can be merged or loaded at inference.

### Architecture change for custom model

Point the `GATEWAY_URL` secret, and `CHAT_MODELS` in `worker.js`, at your HuggingFace Inference Endpoint running the fine-tuned model.

## Deploy

```bash
npx wrangler deploy
```
