import { describe, mock, test } from 'node:test';
import { expect } from '@std/expect';
import { render } from '@testing-library/react';
import { useShallowMemo } from '../use-shallow-memo.ts';

interface TestComponentProps {
  value: unknown;
  logger: {
    render: (value: unknown) => void;
  };
}

function TestComponent({ value, logger }: TestComponentProps) {
  const memoizedValue = useShallowMemo(value);

  logger.render(memoizedValue);

  return null;
}

describe('useShallowMemo', () => {
  test('should return previous value when objects are shallow equal', () => {
    const logger = {
      render: mock.fn(),
    };

    const first = { id: 1, name: 'John' };

    const { rerender } = render(<TestComponent value={first} logger={logger} />);

    expect(logger.render.mock.callCount()).toBe(1);
    expect(logger.render.mock.calls[0]?.arguments[0]).toBe(first);

    // new object with the same entries
    const equal = { id: 1, name: 'John' };

    rerender(<TestComponent value={equal} logger={logger} />);

    expect(logger.render.mock.callCount()).toBe(2);
    expect(logger.render.mock.calls[1]?.arguments[0]).toBe(first);

    // object with a changed entry
    const changed = { id: 1, name: 'Jane' };

    rerender(<TestComponent value={changed} logger={logger} />);

    expect(logger.render.mock.callCount()).toBe(3);
    expect(logger.render.mock.calls[2]?.arguments[0]).toBe(changed);
  });

  test('should compare arrays shallowly', () => {
    const logger = {
      render: mock.fn(),
    };

    const first = [1, 2, 3];

    const { rerender } = render(<TestComponent value={first} logger={logger} />);

    expect(logger.render.mock.calls[0]?.arguments[0]).toBe(first);

    // new array with the same items
    const equal = [1, 2, 3];

    rerender(<TestComponent value={equal} logger={logger} />);

    expect(logger.render.mock.callCount()).toBe(2);
    expect(logger.render.mock.calls[1]?.arguments[0]).toBe(first);

    // array with a changed item
    const changed = [1, 2, 4];

    rerender(<TestComponent value={changed} logger={logger} />);

    expect(logger.render.mock.callCount()).toBe(3);
    expect(logger.render.mock.calls[2]?.arguments[0]).toBe(changed);
  });

  test('should not compare nested values deeply', () => {
    const logger = {
      render: mock.fn(),
    };

    const nested = { id: 1 };
    const first = { nested };

    const { rerender } = render(<TestComponent value={first} logger={logger} />);

    expect(logger.render.mock.calls[0]?.arguments[0]).toBe(first);

    // new object with the same nested reference
    const equal = { nested };

    rerender(<TestComponent value={equal} logger={logger} />);

    expect(logger.render.mock.callCount()).toBe(2);
    expect(logger.render.mock.calls[1]?.arguments[0]).toBe(first);

    // new object with a new nested object with the same content
    const changed = { nested: { id: 1 } };

    rerender(<TestComponent value={changed} logger={logger} />);

    expect(logger.render.mock.callCount()).toBe(3);
    expect(logger.render.mock.calls[2]?.arguments[0]).toBe(changed);
  });
});
