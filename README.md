# OpenAI-Compatible Serving

A tiny prototype that mirrors how vLLM serves models behind an OpenAI-compatible API.
It runs Qwen/Llama-style requests through a mock engine so you can see the moving
parts without a GPU. Point any OpenAI client at it by changing the base URL.

This is a teaching prototype. The model is faked. The architecture is real.

## What it maps to

```
client (OpenAI SDK / curl)
        |
   POST /v1/chat/completions
        |
   API layer (Hono)              src/server.ts
        |
   AsyncLLMEngine loop           src/engine.ts
        |
   Scheduler (continuous batch)  src/scheduler.ts
        |
   Paged KV cache blocks         src/kvcache.ts
        |
   Model weights (mock)          src/model.ts
        |
   SSE stream back to client
```

- The engine runs a decode loop on a fixed tick. Every active sequence advances by one
  token per step, which is what lets many requests share a single decode pass.
- The scheduler keeps a waiting queue and a running set. New requests join between steps
  as long as the KV cache has free blocks. That is continuous batching.
- The KV cache hands out fixed-size blocks and frees them when a sequence finishes,
  like paged attention keeping memory tight.
- The model just emits deterministic tokens and stops at max_tokens or EOS.

## Run it

```
bun install
bun run start
```

Server listens on http://localhost:8000.

## Try it

List models:

```
curl http://localhost:8000/v1/models
```

Stream a chat completion:

```
bash demo/curl.sh
```

Use the OpenAI SDK with a swapped base URL:

```
bun run demo/client.ts
```

## Docker

```
docker compose up
```

## See the batching

Fire a few streaming requests at once and watch the server logs. The `batch=` number
climbs as requests overlap, and `cache=` shows how many blocks are in use.

```
step batch=5 cache=5/64 blocks pending=5
```

## Endpoints

- `GET /v1/models`
- `POST /v1/chat/completions` (stream and non-stream)
- `POST /v1/completions` (stream and non-stream)
