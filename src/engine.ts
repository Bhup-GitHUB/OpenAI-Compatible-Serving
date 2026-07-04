import type { Sequence } from "./types.ts";
import { KVCache } from "./kvcache.ts";
import { Scheduler } from "./scheduler.ts";
import { nextToken, isEos } from "./model.ts";

const STEP_MS = 40;

export class Engine {
  private cache: KVCache;
  private scheduler: Scheduler;
  private timer: ReturnType<typeof setInterval> | null;
  private counter: number;

  constructor() {
    this.cache = new KVCache();
    this.scheduler = new Scheduler(this.cache);
    this.timer = null;
    this.counter = 0;
  }

  start(): void {
    if (this.timer) {
      return;
    }
    this.timer = setInterval(() => this.step(), STEP_MS);
  }

  submit(params: {
    model: string;
    prompt: string;
    maxTokens: number;
    onToken: (token: string) => void;
    onFinish: (reason: string) => void;
  }): void {
    this.counter += 1;
    const seq: Sequence = {
      id: `seq-${this.counter}`,
      model: params.model,
      prompt: params.prompt,
      maxTokens: params.maxTokens,
      generated: [],
      step: 0,
      finished: false,
      onToken: params.onToken,
      onFinish: params.onFinish,
    };
    this.scheduler.add(seq);
  }

  private step(): void {
    const batch = this.scheduler.batch();
    if (batch.length === 0) {
      return;
    }

    console.log(
      `step batch=${batch.length} cache=${this.cache.usage()} pending=${this.scheduler.pending()}`,
    );

    for (const seq of batch) {
      const token = nextToken(seq);
      if (isEos(token)) {
        seq.finished = true;
        seq.onFinish("stop");
        continue;
      }
      seq.generated.push(token);
      seq.step += 1;
      const admitted = this.cache.append(seq.id, seq.step);
      if (!admitted) {
        seq.finished = true;
        seq.onFinish("length");
        continue;
      }
      seq.onToken(token);
      if (seq.step >= seq.maxTokens) {
        seq.finished = true;
        seq.onFinish("length");
      }
    }

    this.scheduler.reap();
  }
}

export const engine = new Engine();
