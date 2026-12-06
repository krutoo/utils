export function range(end: number): IterableIterator<number>;

export function range(start: number, end: number, step?: number): IterableIterator<number>;

/**
 * Iterates over progression from `start` up to, but not including, `end`.
 * A `step` of -1 is used if a negative `start` is specified without an `end` or step.
 * If `end` is not specified, it's set to start with start then set to 0.
 * @param start Start.
 * @param end End.
 * @param step Step.
 * @yields Number.
 */
export function* range(start: number, end?: number, step?: number): IterableIterator<number> {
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
}
