export type Role = "system" | "user" | "assistant";

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface ChatCompletionRequest {
  model: string;
  messages: ChatMessage[];
  max_tokens?: number;
  stream?: boolean;
}

export interface CompletionRequest {
  model: string;
  prompt: string;
  max_tokens?: number;
  stream?: boolean;
}

export interface Sequence {
  id: string;
  model: string;
  prompt: string;
  maxTokens: number;
  generated: string[];
  step: number;
  finished: boolean;
  onToken: (token: string) => void;
  onFinish: (reason: string) => void;
}

export interface TokenChunk {
  token: string;
  done: boolean;
}
