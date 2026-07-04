const TOTAL_BLOCKS = 64;
const TOKENS_PER_BLOCK = 16;

export class KVCache {
  private freeBlocks: number;
  private blocksBySeq: Map<string, number>;

  constructor() {
    this.freeBlocks = TOTAL_BLOCKS;
    this.blocksBySeq = new Map();
  }

  canAdmit(): boolean {
    return this.freeBlocks > 0;
  }

  append(seqId: string, tokenCount: number): boolean {
    const needed = Math.ceil(tokenCount / TOKENS_PER_BLOCK);
    const held = this.blocksBySeq.get(seqId) ?? 0;
    if (needed <= held) {
      return true;
    }
    const extra = needed - held;
    if (extra > this.freeBlocks) {
      return false;
    }
    this.freeBlocks -= extra;
    this.blocksBySeq.set(seqId, held + extra);
    return true;
  }

  free(seqId: string): void {
    const held = this.blocksBySeq.get(seqId);
    if (held === undefined) {
      return;
    }
    this.freeBlocks += held;
    this.blocksBySeq.delete(seqId);
  }

  usage(): string {
    const used = TOTAL_BLOCKS - this.freeBlocks;
    return `${used}/${TOTAL_BLOCKS} blocks`;
  }
}
