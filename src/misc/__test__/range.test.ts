import { describe, test } from 'node:test';
import { expect } from '@std/expect';
import { range } from '../range.ts';

describe('range', () => {
  test('should iterate from 0 to end when called with one argument', () => {
    expect([...range(5)]).toEqual([0, 1, 2, 3, 4]);
    expect([...range(1)]).toEqual([0]);
    expect([...range(0)]).toEqual([]);
  });

  test('should iterate downward from 0 when called with one negative argument', () => {
    expect([...range(-3)]).toEqual([0, -1, -2]);
  });

  test('should iterate from start up to end', () => {
    expect([...range(2, 6)]).toEqual([2, 3, 4, 5]);
    expect([...range(-5, -2)]).toEqual([-5, -4, -3]);
    expect([...range(3, 3)]).toEqual([]);
  });

  test('should use negative step automatically when start is greater than end', () => {
    expect([...range(5, 2)]).toEqual([5, 4, 3]);
    expect([...range(-2, -5)]).toEqual([-2, -3, -4]);
  });

  test('should respect explicit step', () => {
    expect([...range(0, 10, 2)]).toEqual([0, 2, 4, 6, 8]);
    expect([...range(5, 0, -2)]).toEqual([5, 3, 1]);
    expect([...range(1, -2, -1)]).toEqual([1, 0, -1]);
    expect([...range(0, 5, 10)]).toEqual([0]);
  });

  test('should return empty result when step direction does not reach end', () => {
    expect([...range(0, 5, -1)]).toEqual([]);
    expect([...range(5, 0, 1)]).toEqual([]);
  });

  test('should handle zero step', () => {
    expect([...range(2, 2, 0)]).toEqual([]);
    expect([...range(2, 5, 0)]).toEqual([2, 2, 2]);
    expect([...range(5, 2, 0)]).toEqual([5, 5, 5]);
  });

  test('should work with fractional step', () => {
    expect([...range(0, 1, 0.5)]).toEqual([0, 0.5]);
  });

  test('should return an iterator', () => {
    const iterator = range(3);

    expect(typeof iterator[Symbol.iterator]).toBe('function');
    expect(iterator.next()).toEqual({ value: 0, done: false });
    expect(iterator.next()).toEqual({ value: 1, done: false });
    expect(iterator.next()).toEqual({ value: 2, done: false });
    expect(iterator.next()).toEqual({ value: undefined, done: true });
  });
});

describe('range.around', () => {
  test('should work with defaults', () => {
    expect([...range.around(0)]).toEqual([-1, 0, 1]);
    expect([...range.around(1)]).toEqual([0, 1, 2]);
    expect([...range.around(2)]).toEqual([1, 2, 3]);
    expect([...range.around(10)]).toEqual([9, 10, 11]);
    expect([...range.around(54)]).toEqual([53, 54, 55]);
  });

  test('should handle options', () => {
    expect([...range.around(0, { min: -10, radius: 3 })]).toEqual([-3, -2, -1, 0, 1, 2, 3]);
    expect([...range.around(3, { radius: 3 })]).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect([...range.around(97, { radius: 2, max: 98 })]).toEqual([95, 96, 97, 98]);
    expect([...range.around(99, { radius: 2, max: 100 })]).toEqual([97, 98, 99, 100]);
    expect([...range.around(1, { radius: 2 })]).toEqual([-1, 0, 1, 2, 3]);
    expect([...range.around(5, { radius: 0 })]).toEqual([5]);
    expect([...range.around(5, { radius: 0, min: 10 })]).toEqual([]);
  });
});
