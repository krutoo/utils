import { describe, mock, test } from 'node:test';
import { expect } from '@std/expect';
import { TimerPool, type TimersAPI } from '../timer-pool.ts';

class TestTimerPool extends TimerPool {
  getEntries() {
    return this.timers;
  }
}

type TimeoutId = ReturnType<typeof setTimeout>;
type IntervalId = ReturnType<typeof setInterval>;
type FrameId = ReturnType<typeof requestAnimationFrame>;

/**
 * Fully controllable timers API.
 * Callbacks are invoked only when a corresponding `run*` method is called.
 */
class FakeTimers implements TimersAPI {
  public readonly timeouts = new Map<TimeoutId, () => void>();
  public readonly intervals = new Map<IntervalId, () => void>();
  public readonly frames = new Map<FrameId, FrameRequestCallback>();

  public readonly clearedTimeouts: TimeoutId[] = [];
  public readonly clearedIntervals: IntervalId[] = [];
  public readonly cancelledFrames: FrameId[] = [];

  private nextId = 1;
  private readonly sameHandleForAllTypes: boolean;

  constructor(options: { sameHandleForAllTypes?: boolean } = {}) {
    this.sameHandleForAllTypes = options.sameHandleForAllTypes ?? false;
  }

  setTimeout = ((callback: () => void) => {
    const id = this.createHandle() as unknown as TimeoutId;

    this.timeouts.set(id, callback);

    return id;
  }) as unknown as typeof setTimeout;

  clearTimeout = ((id: TimeoutId) => {
    this.clearedTimeouts.push(id);
    this.timeouts.delete(id);
  }) as unknown as typeof clearTimeout;

  setInterval = ((callback: () => void) => {
    const id = this.createHandle() as unknown as IntervalId;

    this.intervals.set(id, callback);

    return id;
  }) as unknown as typeof setInterval;

  clearInterval = ((id: IntervalId) => {
    this.clearedIntervals.push(id);
    this.intervals.delete(id);
  }) as unknown as typeof clearInterval;

  requestAnimationFrame = ((callback: FrameRequestCallback) => {
    const id = this.createHandle() as FrameId;

    this.frames.set(id, callback);

    return id;
  }) as typeof requestAnimationFrame;

  cancelAnimationFrame = ((id: FrameId) => {
    this.cancelledFrames.push(id);
    this.frames.delete(id);
  }) as typeof cancelAnimationFrame;

  runTimeouts(): void {
    for (const [id, callback] of [...this.timeouts]) {
      if (!this.timeouts.has(id)) {
        continue;
      }

      this.timeouts.delete(id);
      callback();
    }
  }

  runIntervals(times = 1): void {
    for (let index = 0; index < times; index++) {
      for (const [id, callback] of [...this.intervals]) {
        if (!this.intervals.has(id)) {
          continue;
        }

        callback();
      }
    }
  }

  runFrames(timestamp = 0): void {
    for (const [id, callback] of [...this.frames]) {
      if (!this.frames.has(id)) {
        continue;
      }

      this.frames.delete(id);
      callback(timestamp);
    }
  }

  private createHandle(): number {
    return this.sameHandleForAllTypes ? 1 : this.nextId++;
  }
}

describe('TimerPool', () => {
  test('constructor should not fail in env without request/cancelAnimationFrame', () => {
    expect(() => new TimerPool()).not.toThrow();
  });

  describe('default timers API (Node.js)', () => {
    test('should track Node.js Timeout objects as distinct handles', async () => {
      const pool = new TestTimerPool();
      const firstSpy = mock.fn();
      const secondSpy = mock.fn();

      const firstId = pool.setTimeout(firstSpy, 10);
      pool.setTimeout(secondSpy, 10);

      // Node.js returns objects, so handles should not be collapsed into one entry
      expect(pool.getEntries().size).toBe(2);

      pool.clearTimeout(firstId);

      expect(pool.getEntries().size).toBe(1);

      await new Promise<void>(resolve => {
        setTimeout(resolve, 30);
      });

      expect(firstSpy.mock.callCount()).toBe(0);
      expect(secondSpy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);
    });

    test('should track and clear Node.js interval handles', async () => {
      const pool = new TestTimerPool();
      const spy = mock.fn();

      const intervalId = pool.setInterval(spy, 10);

      await new Promise<void>(resolve => {
        setTimeout(resolve, 35);
      });

      const callCount = spy.mock.callCount();
      expect(callCount > 0).toBe(true);
      expect(pool.getEntries().size).toBe(1);

      pool.clearInterval(intervalId);

      await new Promise<void>(resolve => {
        setTimeout(resolve, 30);
      });

      expect(spy.mock.callCount()).toBe(callCount);
      expect(pool.getEntries().size).toBe(0);
    });
  });

  describe('setTimeout()', () => {
    test('should register timer, call callback and remove entry', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const spy = mock.fn();

      const timerId = pool.setTimeout(spy, 100);

      expect(timerId).toBe(1);
      expect(timers.timeouts.has(timerId)).toBe(true);
      expect(pool.getEntries().size).toBe(1);
      expect(spy.mock.callCount()).toBe(0);

      timers.runTimeouts();

      expect(spy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);
      expect(timers.timeouts.size).toBe(0);

      // callback should not be called twice
      timers.runTimeouts();
      expect(spy.mock.callCount()).toBe(1);
    });

    test('clearTimeout() should clear timer and remove entry', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const spy = mock.fn();

      const timerId = pool.setTimeout(spy, 100);

      pool.clearTimeout(timerId);

      expect(timers.clearedTimeouts).toEqual([timerId]);
      expect(pool.getEntries().size).toBe(0);

      timers.runTimeouts();
      expect(spy.mock.callCount()).toBe(0);
    });

    test('clearTimeout() should not affect other timers', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const firstSpy = mock.fn();
      const secondSpy = mock.fn();

      const firstId = pool.setTimeout(firstSpy, 100);
      pool.setTimeout(secondSpy, 100);

      pool.clearTimeout(firstId);

      expect(pool.getEntries().size).toBe(1);

      timers.runTimeouts();

      expect(firstSpy.mock.callCount()).toBe(0);
      expect(secondSpy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);
    });

    test('clearTimeout() should not throw for unknown timer id', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });

      expect(() => pool.clearTimeout(999 as unknown as TimeoutId)).not.toThrow();
      expect(timers.clearedTimeouts).toEqual([999]);
      expect(pool.getEntries().size).toBe(0);
    });

    test('should remove entry when callback throws', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });

      pool.setTimeout(() => {
        throw new Error('boom');
      }, 100);

      expect(pool.getEntries().size).toBe(1);
      expect(() => timers.runTimeouts()).toThrow('boom');
      expect(pool.getEntries().size).toBe(0);
      expect(timers.timeouts.size).toBe(0);
    });
  });

  describe('setInterval()', () => {
    test('should register interval, call callback repeatedly and keep entry', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const spy = mock.fn();

      const intervalId = pool.setInterval(spy, 100);

      expect(intervalId).toBe(1);
      expect(timers.intervals.has(intervalId)).toBe(true);
      expect(pool.getEntries().size).toBe(1);

      timers.runIntervals(3);

      expect(spy.mock.callCount()).toBe(3);
      expect(pool.getEntries().size).toBe(1);

      pool.clearInterval(intervalId);

      expect(timers.clearedIntervals).toEqual([intervalId]);
      expect(pool.getEntries().size).toBe(0);

      timers.runIntervals(3);
      expect(spy.mock.callCount()).toBe(3);
    });

    test('clearInterval() should not affect other intervals', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const firstSpy = mock.fn();
      const secondSpy = mock.fn();

      const firstId = pool.setInterval(firstSpy, 100);
      pool.setInterval(secondSpy, 100);

      pool.clearInterval(firstId);

      expect(pool.getEntries().size).toBe(1);

      timers.runIntervals();

      expect(firstSpy.mock.callCount()).toBe(0);
      expect(secondSpy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(1);
    });

    test('clearInterval() should not throw for unknown timer id', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });

      expect(() => pool.clearInterval(999 as unknown as IntervalId)).not.toThrow();
      expect(timers.clearedIntervals).toEqual([999]);
      expect(pool.getEntries().size).toBe(0);
    });

    test('should keep entry when callback throws', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });

      pool.setInterval(() => {
        throw new Error('boom');
      }, 100);

      expect(() => timers.runIntervals()).toThrow('boom');
      expect(pool.getEntries().size).toBe(1);
      expect(timers.intervals.size).toBe(1);
    });
  });

  describe('requestAnimationFrame()', () => {
    test('should register frame, pass timestamp and remove entry', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const spy = mock.fn();

      const frameId = pool.requestAnimationFrame(spy);

      expect(frameId).toBe(1);
      expect(timers.frames.has(frameId)).toBe(true);
      expect(pool.getEntries().size).toBe(1);

      timers.runFrames(123.5);

      expect(spy.mock.callCount()).toBe(1);
      expect(spy.mock.calls[0]?.arguments[0]).toBe(123.5);
      expect(pool.getEntries().size).toBe(0);
      expect(timers.frames.size).toBe(0);

      // frame callback should not be called twice
      timers.runFrames(456);
      expect(spy.mock.callCount()).toBe(1);
    });

    test('cancelAnimationFrame() should cancel frame and remove entry', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const spy = mock.fn();

      const frameId = pool.requestAnimationFrame(spy);

      pool.cancelAnimationFrame(frameId);

      expect(timers.cancelledFrames).toEqual([frameId]);
      expect(pool.getEntries().size).toBe(0);

      timers.runFrames();
      expect(spy.mock.callCount()).toBe(0);
    });

    test('cancelAnimationFrame() should not affect other frames', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const firstSpy = mock.fn();
      const secondSpy = mock.fn();

      const firstId = pool.requestAnimationFrame(firstSpy);
      pool.requestAnimationFrame(secondSpy);

      pool.cancelAnimationFrame(firstId);

      expect(pool.getEntries().size).toBe(1);

      timers.runFrames();

      expect(firstSpy.mock.callCount()).toBe(0);
      expect(secondSpy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);
    });

    test('cancelAnimationFrame() should not throw for unknown frame id', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });

      expect(() => pool.cancelAnimationFrame(999)).not.toThrow();
      expect(timers.cancelledFrames).toEqual([999]);
      expect(pool.getEntries().size).toBe(0);
    });

    test('should remove entry when callback throws', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });

      pool.requestAnimationFrame(() => {
        throw new Error('boom');
      });

      expect(pool.getEntries().size).toBe(1);
      expect(() => timers.runFrames()).toThrow('boom');
      expect(pool.getEntries().size).toBe(0);
      expect(timers.frames.size).toBe(0);
    });
  });

  describe('clearAll()', () => {
    test('should clear all timer types and remove all entries', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const timeoutSpy = mock.fn();
      const intervalSpy = mock.fn();
      const frameSpy = mock.fn();

      pool.setTimeout(timeoutSpy, 100);
      pool.setInterval(intervalSpy, 100);
      pool.requestAnimationFrame(frameSpy);

      expect(pool.getEntries().size).toBe(3);

      pool.clearAll();

      expect(pool.getEntries().size).toBe(0);
      expect(timers.timeouts.size).toBe(0);
      expect(timers.intervals.size).toBe(0);
      expect(timers.frames.size).toBe(0);

      timers.runTimeouts();
      timers.runIntervals();
      timers.runFrames();

      expect(timeoutSpy.mock.callCount()).toBe(0);
      expect(intervalSpy.mock.callCount()).toBe(0);
      expect(frameSpy.mock.callCount()).toBe(0);
    });

    test('should not affect timers from another pool', () => {
      const timers = new FakeTimers();
      const firstPool = new TestTimerPool({ timersAPI: timers });
      const secondPool = new TestTimerPool({ timersAPI: timers });
      const firstSpy = mock.fn();
      const secondSpy = mock.fn();

      firstPool.setTimeout(firstSpy, 100);
      secondPool.setTimeout(secondSpy, 100);

      firstPool.clearAll();

      expect(firstPool.getEntries().size).toBe(0);
      expect(secondPool.getEntries().size).toBe(1);

      timers.runTimeouts();

      expect(firstSpy.mock.callCount()).toBe(0);
      expect(secondSpy.mock.callCount()).toBe(1);
    });

    test('should be safe to call twice and allow registering new timers after', () => {
      const timers = new FakeTimers();
      const pool = new TestTimerPool({ timersAPI: timers });
      const firstSpy = mock.fn();
      const secondSpy = mock.fn();

      pool.setTimeout(firstSpy, 100);
      pool.clearAll();

      expect(() => pool.clearAll()).not.toThrow();
      expect(pool.getEntries().size).toBe(0);

      pool.setTimeout(secondSpy, 100);
      expect(pool.getEntries().size).toBe(1);

      timers.runTimeouts();

      expect(firstSpy.mock.callCount()).toBe(0);
      expect(secondSpy.mock.callCount()).toBe(1);
    });
  });

  describe('timer keys', () => {
    test('should keep timers with equal handles from different timer types', () => {
      const timers = new FakeTimers({ sameHandleForAllTypes: true });
      const pool = new TestTimerPool({ timersAPI: timers });
      const timeoutSpy = mock.fn();
      const intervalSpy = mock.fn();
      const frameSpy = mock.fn();

      const timeoutId = pool.setTimeout(timeoutSpy, 100);
      const intervalId = pool.setInterval(intervalSpy, 100);
      const frameId = pool.requestAnimationFrame(frameSpy);

      // all handles are equal but entries should not overwrite each other
      expect(timeoutId).toBe(1);
      expect(intervalId).toBe(1);
      expect(frameId).toBe(1);
      expect(pool.getEntries().size).toBe(3);

      timers.runTimeouts();
      timers.runIntervals();
      timers.runFrames();

      expect(timeoutSpy.mock.callCount()).toBe(1);
      expect(intervalSpy.mock.callCount()).toBe(1);
      expect(frameSpy.mock.callCount()).toBe(1);

      // interval entry should stay registered
      expect(pool.getEntries().size).toBe(1);

      pool.clearAll();
      expect(pool.getEntries().size).toBe(0);
    });
  });
});
