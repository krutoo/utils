export type TimerPoolEntry =
  | {
      type: 'timeout';
      timerId: ReturnType<typeof setTimeout>;
    }
  | {
      type: 'interval';
      timerId: ReturnType<typeof setInterval>;
    }
  | {
      type: 'raf';
      timerId: ReturnType<typeof requestAnimationFrame>;
    };

export interface TimersAPI {
  setTimeout: typeof setTimeout;
  clearTimeout: typeof clearTimeout;

  setInterval: typeof setInterval;
  clearInterval: typeof clearInterval;

  requestAnimationFrame: typeof requestAnimationFrame;
  cancelAnimationFrame: typeof cancelAnimationFrame;
}

export interface TimerPoolOptions {
  /** Timers API. By default global functions will be used. */
  timersAPI?: TimersAPI;
}

/**
 * Timer pool.
 * Primarily exists for able to clear all registered timers.
 */
export class TimerPool {
  protected api: TimersAPI;
  protected timers: Map<string, TimerPoolEntry>;

  constructor(options?: TimerPoolOptions) {
    this.api = options?.timersAPI ?? globalThis;
    this.timers = new Map();
  }

  setTimeout(callback: VoidFunction, ms?: number): ReturnType<typeof setTimeout> {
    const entry: TimerPoolEntry = {
      type: 'timeout',
      timerId: this.api.setTimeout(() => {
        this.timers.delete(entryId);
        callback();
      }, ms),
    };

    const entryId = this.register(entry);

    return entry.timerId;
  }

  clearTimeout(timerId: ReturnType<typeof setTimeout>): void {
    this.timers.delete(this.getEntryId('timeout', timerId));
    this.api.clearTimeout(timerId);
  }

  setInterval(callback: VoidFunction, ms?: number): ReturnType<typeof setInterval> {
    const entry: TimerPoolEntry = {
      type: 'interval',
      timerId: this.api.setInterval(() => {
        callback();
      }, ms),
    };

    this.register(entry);

    return entry.timerId;
  }

  clearInterval(timerId: ReturnType<typeof setInterval>): void {
    this.timers.delete(this.getEntryId('interval', timerId));
    this.api.clearInterval(timerId);
  }

  requestAnimationFrame(callback: FrameRequestCallback): ReturnType<typeof requestAnimationFrame> {
    const entry: TimerPoolEntry = {
      type: 'raf',
      timerId: this.api.requestAnimationFrame(ts => {
        this.timers.delete(entryId);
        callback(ts);
      }),
    };

    const entryId = this.register(entry);

    return entry.timerId;
  }

  cancelAnimationFrame(timerId: ReturnType<typeof requestAnimationFrame>): void {
    this.timers.delete(this.getEntryId('raf', timerId));
    this.api.cancelAnimationFrame(timerId);
  }

  clearAll(): void {
    for (const item of this.timers.values()) {
      switch (item.type) {
        case 'timeout': {
          this.api.clearTimeout(item.timerId);
          continue;
        }
        case 'interval': {
          this.api.clearInterval(item.timerId);
          continue;
        }
        case 'raf': {
          this.api.cancelAnimationFrame(item.timerId);
          continue;
        }
      }
    }
    this.timers.clear();
  }

  protected register(entry: TimerPoolEntry): string {
    const entryId = this.getEntryId(entry.type, entry.timerId);

    this.timers.set(entryId, entry);

    return entryId;
  }

  protected getEntryId(type: TimerPoolEntry['type'], timerId: unknown): string {
    return `${type}:${timerId}`;
  }
}
