/** Options for `around` function. */
export interface AroundOptions {
  /** Range size. For radius = 2 and target = 3 result will be [1, 2, 3, 4, 5]. */
  radius?: number;

  /** Bottom limit of range. */
  min?: number;

  /** Top limit of range. */
  max?: number;
}

export interface RangeFn {
  (end: number): IterableIterator<number>;

  (start: number, end: number, step?: number): IterableIterator<number>;

  /**
   * Iterates over numbers around target number, including target number.
   * Useful for making pagination buttons in UI.
   * @param target Target value.
   * @param options Options of borders and range of result set of numbers.
   * @yields Number.
   */
  around(target: number, options?: AroundOptions): IterableIterator<number>;
}

/**
 * Iterates over progression from `start` up to, but not including, `end`.
 * A `step` of -1 is used if a negative `start` is specified without an `end` or step.
 * If `end` is not specified, it's set to start with start then set to 0.
 * @param start Start.
 * @param end End.
 * @param step Step.
 * @yields Number.
 */
export const range: RangeFn = function* (
  start: number,
  end?: number,
  step?: number,
): IterableIterator<number> {
  let from = start;
  let to = end;

  if (to === undefined) {
    to = from;
    from = 0;
  }

  const inc = step ?? (from < to ? 1 : -1);

  if (inc === 0) {
    if (from === to) {
      return;
    }

    for (let i = 0; i < Math.abs(to - from); i++) {
      yield from;
    }

    return;
  }

  const length = Math.max(Math.ceil((to - from) / inc), 0);

  for (let i = 0; i < length; i++) {
    yield from + i * inc;
  }
};

range.around = function* around(target, options) {
  const radius = options?.radius ?? 1;
  const min = options?.min ?? -Infinity;
  const max = options?.max ?? Infinity;

  for (let i = Math.max(min, target - radius); i <= Math.min(max, target + radius); i++) {
    yield i;
  }
};
