import { useContext, useState } from 'react';
import { noop } from '../misc/noop.ts';
import { useIsomorphicLayoutEffect } from '../react/use-isomorphic-layout-effect.ts';
import { useLatestRef } from '../react/use-latest-ref.ts';
import { useStableCallback } from '../react/use-stable-callback.ts';
import { MatchMediaContext } from './match-media-context.ts';

export interface UseMatchMediaOptions {
  /**
   * Mode of how hook will be work.
   *
   * Possible values:
   * - `stateful` (default) - hook will update returned state and cause rerender.
   * - `stateless` - hook will not update returned state.
   *
   * If you want to observe media query list without re-renders
   * you can set `mode: 'stateless'` and also `onChange` to listen changes.
   */
  mode?: 'stateful' | 'stateless';

  /**
   * Will be called each time media query list changes.
   * Also will be called once during listening initialization.
   */
  onChange?: (mql: MediaQueryList) => void;

  /**
   * Initial returned state. Used before subscription effect applied.
   */
  defaultState?: boolean | (() => boolean);
}

/**
 * Hook of state of match media query.
 * @param query Query.
 * @param options Options.
 * @returns Boolean.
 */
export function useMatchMedia(
  query: string,
  { mode = 'stateful', onChange = noop, defaultState = false }: UseMatchMediaOptions = {},
): boolean {
  const { matchMedia } = useContext(MatchMediaContext);
  const [state, setState] = useState(defaultState);

  const modeRef = useLatestRef(mode);
  const handleChange = useStableCallback(onChange);

  useIsomorphicLayoutEffect(() => {
    const mql = matchMedia(query);

    const sync = () => {
      if (modeRef.current === 'stateful') {
        setState(mql.matches);
      }

      handleChange(mql);
    };

    sync();

    mql.addEventListener('change', sync);

    return () => {
      mql.removeEventListener('change', sync);
    };
  }, [
    query,
    matchMedia,

    // stable:
    modeRef,
    handleChange,
  ]);

  return state;
}
