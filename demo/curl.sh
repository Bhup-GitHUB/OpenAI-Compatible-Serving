#!/usr/bin/env bash
set -e

BASE_URL="${BASE_URL:-http://localhost:8000}"

curl -sN "$BASE_URL/v1/chat/completions" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "mock-qwen",
    "messages": [{"role": "user", "content": "explain continuous batching in one line"}],
    "max_tokens": 20,
    "stream": true
  }'
