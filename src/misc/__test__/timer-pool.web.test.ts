import { describe, mock, test } from 'node:test';
import { expect } from '@std/expect';
import { TimerPool } from '../timer-pool.ts';

class TestTimerPool extends TimerPool {
  getEntries() {
    return this.timers;
  }
}

describe('TimerPool', () => {
  test('setTimeout() should work correctly', () => {
    mock.timers.enable({ apis: ['setTimeout'] });

    try {
      const spy = mock.fn();
      const pool = new TestTimerPool();

      expect(spy.mock.callCount()).toBe(0);
      expect(pool.getEntries().size).toBe(0);

      // register timeout
      pool.setTimeout(spy, 1000);
      expect(spy.mock.callCount()).toBe(0);
      expect(pool.getEntries().size).toBe(1);

      // activate timeout
      mock.timers.tick(1000);
      expect(spy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);

      // register timeout
      pool.setTimeout(spy, 1000);
      expect(spy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(1);

      // clear all timers
      pool.clearAll();
      expect(spy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);

      // wait for unregistered timeout
      mock.timers.tick(1000);
      expect(spy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);
    } finally {
      mock.timers.reset();
    }
  });

  test('clearTimeout() should clear timeout registered with global API', () => {
    mock.timers.enable({ apis: ['setTimeout'] });

    try {
      const spy = mock.fn();
      const pool = new TestTimerPool();

      const timerId = pool.setTimeout(spy, 1000);

      pool.clearTimeout(timerId);

      expect(pool.getEntries().size).toBe(0);

      mock.timers.tick(1000);

      expect(spy.mock.callCount()).toBe(0);
      expect(pool.getEntries().size).toBe(0);
    } finally {
      mock.timers.reset();
    }
  });

  test('setInterval() should work correctly', () => {
    mock.timers.enable({ apis: ['setInterval'] });

    try {
      const spy = mock.fn();
      const pool = new TestTimerPool();

      expect(spy.mock.callCount()).toBe(0);
      expect(pool.getEntries().size).toBe(0);

      // register interval
      pool.setInterval(spy, 1000);
      expect(spy.mock.callCount()).toBe(0);
      expect(pool.getEntries().size).toBe(1);

      // wait for interval
      mock.timers.tick(1000);
      expect(spy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(1);

      // wait for interval
      mock.timers.tick(1000);
      expect(spy.mock.callCount()).toBe(2);
      expect(pool.getEntries().size).toBe(1);

      // wait for interval
      mock.timers.tick(1000);
      expect(spy.mock.callCount()).toBe(3);
      expect(pool.getEntries().size).toBe(1);

      // clear all timers
      pool.clearAll();
      expect(spy.mock.callCount()).toBe(3);
      expect(pool.getEntries().size).toBe(0);

      // wait for interval
      mock.timers.tick(1000);
      expect(spy.mock.callCount()).toBe(3);
      expect(pool.getEntries().size).toBe(0);
    } finally {
      mock.timers.reset();
    }
  });

  test('clearInterval() should clear interval registered with global API', () => {
    mock.timers.enable({ apis: ['setInterval'] });

    try {
      const spy = mock.fn();
      const pool = new TestTimerPool();

      const intervalId = pool.setInterval(spy, 1000);

      mock.timers.tick(1000);
      expect(spy.mock.callCount()).toBe(1);

      pool.clearInterval(intervalId);
      expect(pool.getEntries().size).toBe(0);

      mock.timers.tick(2000);

      expect(spy.mock.callCount()).toBe(1);
      expect(pool.getEntries().size).toBe(0);
    } finally {
      mock.timers.reset();
    }
  });

  test('setTimeout() should drop entry when callback throws', context => {
    context.mock.timers.enable({ apis: ['setTimeout'] });

    try {
      const pool = new TestTimerPool();

      pool.setTimeout(() => {
        throw new Error('boom');
      }, 100);
      expect(pool.getEntries().size).toBe(1);

      expect(() => context.mock.timers.tick(100)).toThrow('boom');
      expect(pool.getEntries().size).toBe(0);
    } finally {
      context.mock.timers.reset();
    }
  });

  test('requestAnimationFrame() should work with global API', async () => {
    const pool = new TestTimerPool();
    const spy = mock.fn();

    const frameDone = new Promise<number>(resolve => {
      pool.requestAnimationFrame(timestamp => {
        spy(timestamp);
        resolve(timestamp);
      });
    });

    expect(pool.getEntries().size).toBe(1);

    const timestamp = await frameDone;

    expect(spy.mock.callCount()).toBe(1);
    expect(spy.mock.calls[0]?.arguments[0]).toBe(timestamp);
    expect(pool.getEntries().size).toBe(0);
  });

  test('cancelAnimationFrame() should cancel frame registered with global API', async () => {
    const pool = new TestTimerPool();
    const spy = mock.fn();

    const frameId = pool.requestAnimationFrame(spy);

    pool.cancelAnimationFrame(frameId);

    expect(pool.getEntries().size).toBe(0);

    // wait for a couple of frames to make sure callback would have been called
    await new Promise<void>(resolve => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      });
    });

    expect(spy.mock.callCount()).toBe(0);
  });

  test('clearAll() should clear all timer types registered with global API', async () => {
    const pool = new TestTimerPool();
    const timeoutSpy = mock.fn();
    const intervalSpy = mock.fn();
    const frameSpy = mock.fn();

    pool.setTimeout(timeoutSpy, 10);
    pool.setInterval(intervalSpy, 10);
    pool.requestAnimationFrame(frameSpy);

    expect(pool.getEntries().size).toBe(3);

    pool.clearAll();

    expect(pool.getEntries().size).toBe(0);

    await new Promise<void>(resolve => {
      setTimeout(resolve, 50);
    });

    expect(timeoutSpy.mock.callCount()).toBe(0);
    expect(intervalSpy.mock.callCount()).toBe(0);
    expect(frameSpy.mock.callCount()).toBe(0);
  });
});
