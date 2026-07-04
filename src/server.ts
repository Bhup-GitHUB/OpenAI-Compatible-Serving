import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { engine } from "./engine.ts";
import type {
  ChatCompletionRequest,
  CompletionRequest,
  ChatMessage,
} from "./types.ts";

const app = new Hono();
const PORT = 8000;

engine.start();

function now(): number {
  return Math.floor(Date.now() / 1000);
}

function id(prefix: string): string {
  return `${prefix}-${now()}-${Math.floor(Math.random() * 1e6)}`;
}

function promptFromMessages(messages: ChatMessage[]): string {
  return messages.map((m) => `${m.role}: ${m.content}`).join("\n");
}

interface RunResult {
  text: string;
  reason: string;
}

function collect(
  model: string,
  prompt: string,
  maxTokens: number,
): Promise<RunResult> {
  return new Promise((resolve) => {
    let text = "";
    engine.submit({
      model,
      prompt,
      maxTokens,
      onToken: (token) => {
        text += token;
      },
      onFinish: (reason) => resolve({ text, reason }),
    });
  });
}

app.get("/v1/models", (c) => {
  return c.json({
    object: "list",
    data: [
      { id: "mock-qwen", object: "model", owned_by: "local" },
      { id: "mock-llama", object: "model", owned_by: "local" },
    ],
  });
});

app.post("/v1/chat/completions", async (c) => {
  const body = await c.req.json<ChatCompletionRequest>();
  const model = body.model ?? "mock-qwen";
  const prompt = promptFromMessages(body.messages ?? []);
  const maxTokens = body.max_tokens ?? 32;
  const completionId = id("chatcmpl");

  if (body.stream) {
    return streamSSE(c, async (stream) => {
      await new Promise<void>((resolve) => {
        engine.submit({
          model,
          prompt,
          maxTokens,
          onToken: async (token) => {
            await stream.writeSSE({
              data: JSON.stringify({
                id: completionId,
                object: "chat.completion.chunk",
                created: now(),
                model,
                choices: [
                  { index: 0, delta: { content: token }, finish_reason: null },
                ],
              }),
            });
          },
          onFinish: async (reason) => {
            await stream.writeSSE({
              data: JSON.stringify({
                id: completionId,
                object: "chat.completion.chunk",
                created: now(),
                model,
                choices: [{ index: 0, delta: {}, finish_reason: reason }],
              }),
            });
            await stream.writeSSE({ data: "[DONE]" });
            resolve();
          },
        });
      });
    });
  }

  const result = await collect(model, prompt, maxTokens);
  return c.json({
    id: completionId,
    object: "chat.completion",
    created: now(),
    model,
    choices: [
      {
        index: 0,
        message: { role: "assistant", content: result.text },
        finish_reason: result.reason,
      },
    ],
  });
});

app.post("/v1/completions", async (c) => {
  const body = await c.req.json<CompletionRequest>();
  const model = body.model ?? "mock-qwen";
  const prompt = body.prompt ?? "";
  const maxTokens = body.max_tokens ?? 32;
  const completionId = id("cmpl");

  if (body.stream) {
    return streamSSE(c, async (stream) => {
      await new Promise<void>((resolve) => {
        engine.submit({
          model,
          prompt,
          maxTokens,
          onToken: async (token) => {
            await stream.writeSSE({
              data: JSON.stringify({
                id: completionId,
                object: "text_completion",
                created: now(),
                model,
                choices: [{ index: 0, text: token, finish_reason: null }],
              }),
            });
          },
          onFinish: async (reason) => {
            await stream.writeSSE({
              data: JSON.stringify({
                id: completionId,
                object: "text_completion",
                created: now(),
                model,
                choices: [{ index: 0, text: "", finish_reason: reason }],
              }),
            });
            await stream.writeSSE({ data: "[DONE]" });
            resolve();
          },
        });
      });
    });
  }

  const result = await collect(model, prompt, maxTokens);
  return c.json({
    id: completionId,
    object: "text_completion",
    created: now(),
    model,
    choices: [{ index: 0, text: result.text, finish_reason: result.reason }],
  });
});

console.log(`serving on http://localhost:${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};
