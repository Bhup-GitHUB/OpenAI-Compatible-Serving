import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "http://localhost:8000/v1",
  apiKey: "not-needed",
});

const stream = await client.chat.completions.create({
  model: "mock-qwen",
  messages: [{ role: "user", content: "stream some tokens please" }],
  max_tokens: 20,
  stream: true,
});

for await (const chunk of stream) {
  const delta = chunk.choices[0]?.delta?.content ?? "";
  process.stdout.write(delta);
}

process.stdout.write("\n");
