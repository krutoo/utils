import type { Router, RouterLocation } from './types.ts';
import { cloneLocation, getStubLocation, isEqualLocations, normalizeLocation } from './utils.ts';

export interface BrowserRouterConfig {
  /** Useful when you use BrowserRouter on server. */
  defaultLocation?: RouterLocation;

  /** Root pathname of your application. */
  basename?: string;
}

export interface BrowserRouterWindowAPI extends Pick<
  Window,
  'location' | 'history' | 'scrollTo' | 'addEventListener' | 'removeEventListener'
> {}

export interface BrowserRouterConnectOptions {
  api?: BrowserRouterWindowAPI;
}

/**
 * Router implementation for using in browser environment.
 * Can be used in Node.js (or other server environment: Deno, Bun etc.) while `.connect()` is not called.
 */
export class BrowserRouter implements Router {
  protected basename: string;

  protected location: RouterLocation;

  protected listeners: Set<VoidFunction>;

  protected connection?: {
    readonly api: BrowserRouterWindowAPI;
    readonly disconnect: VoidFunction;
  };

  constructor(options?: BrowserRouterConfig) {
    const basename = options?.basename?.replace(/^\/+|\/+$/g, '') ?? '';

    this.basename = basename ? `/${basename}/` : '/';
    this.location = options?.defaultLocation
      ? cloneLocation(options.defaultLocation)
      : getStubLocation();
    this.listeners = new Set();
  }

  protected setLocation(location: RouterLocation): void {
    if (isEqualLocations(location, this.location)) {
      return;
    }

    this.location = cloneLocation(location);

    for (const listener of this.listeners) {
      listener();
    }
  }

  protected isWithinBasename(url: URL): boolean {
    if (!this.connection) {
      return false;
    }

    const base = new URL(this.basename, this.connection.api.location.href).href;

    return url.href.startsWith(base) && (this.basename === '/' || url.href !== base);
  }

  getLocation(): RouterLocation {
    return this.location;
  }

  navigate(url: string): void {
    if (!this.connection) {
      return;
    }

    const { api } = this.connection;
    const prevUrl = new URL(api.location.href);
    const nextUrl = new URL(url, api.location.href);

    // if url is outside basename or origin changed - full page navigation
    if (!this.isWithinBasename(nextUrl)) {
      api.location.href = nextUrl.href;

      // IMPORTANT: do not call setLocation here: current page may still render until real navigation happens.
      // custom api can observe this navigation via location href getter/setter.

      return;
    }

    // IMPORTANT: URL comparison must be done over URLs and not over normalized locations
    // because URL keeps trailing slash
    if (!isEqualLocations(prevUrl, nextUrl)) {
      const prev = normalizeLocation(prevUrl);
      const next = normalizeLocation(nextUrl);

      api.history.pushState(null, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
      this.setLocation(nextUrl);

      // reset scroll only when route actually changed, not when trailing slash changed,
      // so normalized locations used here instead URLs
      if (!isEqualLocations(prev, next, 'ignoreHash')) {
        api.scrollTo(0, 0);
      }
    }
  }

  go(delta: number): void {
    this.connection?.api.history.go(delta);
  }

  connect(options?: BrowserRouterConnectOptions): VoidFunction {
    if (this.connection) {
      return this.connection.disconnect;
    }

    const api = options?.api ?? globalThis.window;

    const sync = () => {
      const url = new URL(api.location.href);

      this.setLocation(cloneLocation(url));
    };

    sync();

    api.addEventListener('popstate', sync);
    api.addEventListener('hashchange', sync);

    const disconnect = () => {
      delete this.connection;

      api.removeEventListener('popstate', sync);
      api.removeEventListener('hashchange', sync);
    };

    this.connection = {
      api,
      disconnect,
    };

    return disconnect;
  }

  subscribe(listener: VoidFunction): VoidFunction {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }
}
