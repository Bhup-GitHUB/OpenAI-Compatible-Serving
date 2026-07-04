import type { Sequence } from "./types.ts";

const VOCAB = [
  "the", "model", "streams", "tokens", "one", "step", "at", "a", "time",
  "through", "continuous", "batching", "and", "paged", "attention", "keeps",
  "the", "cache", "efficient", "so", "many", "requests", "share", "each",
  "decode", "pass", "on", "the", "gpu",
];

const EOS = "<eos>";

function hashPrompt(prompt: string): number {
  let h = 0;
  for (let i = 0; i < prompt.length; i++) {
    h = (h * 31 + prompt.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function nextToken(seq: Sequence): string {
  if (seq.step >= seq.maxTokens) {
    return EOS;
  }
  const seed = hashPrompt(seq.prompt);
  const index = (seed + seq.step * 7) % VOCAB.length;
  return VOCAB[index] + " ";
}

export function isEos(token: string): boolean {
  return token === EOS;
}
