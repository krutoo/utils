import { type RefObject } from 'react';
import { noop } from '../../misc/noop.ts';
import { zeroDeps } from '../../react/constants.ts';
import { useIsomorphicLayoutEffect } from '../../react/use-isomorphic-layout-effect.ts';
import { useLatestRef } from '../../react/use-latest-ref.ts';
import { useStableCallback } from '../../react/use-stable-callback.ts';
import { DragAndDropBuiltinPlugins } from './builtin-plugins.ts';
import { DragAndDropObserver } from './observer.ts';
import type { UseDragAndDropOptions } from './types.ts';

/**
 * Hook of simple "drag and drop".
 * @param ref Target element.
 * @param options Options.
 */
export function useDragAndDrop<T extends HTMLElement>(
  ref: RefObject<T> | RefObject<T | null> | RefObject<T | undefined>,
  {
    strategy,
    disabled,
    onGrab,
    onMove,
    onDrop,
    plugins,
    reuseEvent,
    extraDeps = zeroDeps,
  }: UseDragAndDropOptions = {},
): void {
  const pluginsRef = useLatestRef(plugins);
  const handleGrab = useStableCallback(onGrab ?? noop);
  const handleMove = useStableCallback(onMove ?? noop);
  const handleDrop = useStableCallback(onDrop ?? noop);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;

    if (disabled || !element) {
      return;
    }

    const observer = new DragAndDropObserver({
      strategy,
      reuseEvent,
      onGrab: handleGrab,
      onMove: handleMove,
      onDrop: handleDrop,
      plugins: pluginsRef.current ?? [
        DragAndDropBuiltinPlugins.cleanSelection(),
        DragAndDropBuiltinPlugins.preventClick(),
        DragAndDropBuiltinPlugins.touchScroll(),
      ],
    });

    return observer.observe(element);
  }, [
    ref,
    disabled,
    strategy,
    reuseEvent,

    // stable:
    handleGrab,
    handleMove,
    handleDrop,
    pluginsRef,

    // eslint-disable-next-line @eslint-react/exhaustive-deps
    ...extraDeps,
  ]);
}
