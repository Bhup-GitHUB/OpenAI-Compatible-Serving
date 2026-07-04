import type { Sequence } from "./types.ts";
import { KVCache } from "./kvcache.ts";

const MAX_BATCH = 8;

export class Scheduler {
  private waiting: Sequence[];
  private running: Sequence[];
  private cache: KVCache;

  constructor(cache: KVCache) {
    this.waiting = [];
    this.running = [];
    this.cache = cache;
  }

  add(seq: Sequence): void {
    this.waiting.push(seq);
  }

  batch(): Sequence[] {
    while (
      this.waiting.length > 0 &&
      this.running.length < MAX_BATCH &&
      this.cache.canAdmit()
    ) {
      const seq = this.waiting.shift()!;
      this.cache.append(seq.id, 1);
      this.running.push(seq);
    }
    return this.running;
  }

  reap(): void {
    const stillRunning: Sequence[] = [];
    for (const seq of this.running) {
      if (seq.finished) {
        this.cache.free(seq.id);
      } else {
        stillRunning.push(seq);
      }
    }
    this.running = stillRunning;
  }

  pending(): number {
    return this.waiting.length + this.running.length;
  }
}
