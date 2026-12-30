import { describe, mock, test } from 'node:test';
import { expect } from '@std/expect';
import { BrowserRouter, type BrowserRouterWindowAPI } from '../browser-router.ts';

class WindowApiMock {
  protected listeners = new Map<string, Set<VoidFunction>>();
  protected currentHref: string;
  protected scrollToCallCount = 0;

  constructor(href: string) {
    this.currentHref = href;
  }

  get api(): BrowserRouterWindowAPI {
    return this as unknown as BrowserRouterWindowAPI;
  }

  get href(): string {
    return this.currentHref;
  }

  get scrollToCalls(): number {
    return this.scrollToCallCount;
  }

  get location(): URL {
    return new URL(this.currentHref);
  }

  set location(value: URL) {
    this.currentHref = value.href;
  }

  readonly history = {
    pushState: (...args: unknown[]) => this.pushState(...args),
    go: () => {},
  };

  scrollTo(): void {
    this.scrollToCallCount++;
  }

  addEventListener(type: string, listener: VoidFunction): void {
    const listeners = this.listeners.get(type) ?? new Set<VoidFunction>();

    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: VoidFunction): void {
    this.listeners.get(type)?.delete(listener);
  }

  protected pushState(...args: unknown[]): void {
    const url = args[2];

    this.currentHref =
      url === undefined || url === null
        ? this.currentHref
        : new URL(String(url), this.currentHref).href;
  }
}

/** API mock that tracks full navigation (location.href assignment) and pushState. */
class NavigationApiMock {
  protected currentHref: string;
  protected hrefAssignmentCount = 0;
  protected pushStateCallCount = 0;
  protected scrollToCallCount = 0;

  readonly location: { href: string };

  constructor(href: string) {
    this.currentHref = href;

    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;

    this.location = {
      get href() {
        return self.currentHref;
      },
      set href(value: string) {
        self.currentHref = value;
        self.hrefAssignmentCount++;
      },
    };
  }

  get api(): BrowserRouterWindowAPI {
    return this as unknown as BrowserRouterWindowAPI;
  }

  get href(): string {
    return this.currentHref;
  }

  get hrefAssignments(): number {
    return this.hrefAssignmentCount;
  }

  get pushStateCalls(): number {
    return this.pushStateCallCount;
  }

  get scrollToCalls(): number {
    return this.scrollToCallCount;
  }

  readonly history = {
    pushState: (...args: unknown[]) => this.pushState(...args),
    go: () => {},
  };

  scrollTo(): void {
    this.scrollToCallCount++;
  }

  addEventListener(): void {}

  removeEventListener(): void {}

  protected pushState(...args: unknown[]): void {
    const url = args[2];

    this.pushStateCallCount++;

    if (url !== undefined && url !== null) {
      this.currentHref = new URL(String(url), this.currentHref).href;
    }
  }
}

/** API mock with a location object mutated by pushState, like a real window.location. */
class LiveLocationApiMock {
  protected readonly currentLocation: URL;

  constructor(href: string) {
    this.currentLocation = new URL(href);
  }

  get api(): BrowserRouterWindowAPI {
    return this as unknown as BrowserRouterWindowAPI;
  }

  get location(): URL {
    return this.currentLocation;
  }

  readonly history = {
    pushState: (...args: unknown[]) => this.pushState(...args),
    go: () => {},
  };

  scrollTo(): void {}

  addEventListener(): void {}

  removeEventListener(): void {}

  protected pushState(...args: unknown[]): void {
    const url = args[2];

    if (url !== undefined && url !== null) {
      this.currentLocation.href = new URL(String(url), this.currentLocation.href).href;
    }
  }
}

describe('BrowserRouter', () => {
  test('should handle second connect call correctly', () => {
    window.history.replaceState(null, '', `/tests/router`);

    const spy = mock.fn();
    const addEventListenerSpy = mock.method(window, 'addEventListener');
    const router = new BrowserRouter();

    router.subscribe(spy);
    expect(spy.mock.callCount()).toBe(0);
    expect(addEventListenerSpy.mock.callCount()).toBe(0);

    const disconnect1 = router.connect();

    expect(addEventListenerSpy.mock.callCount()).toBe(2);
    expect(addEventListenerSpy.mock.calls.map(call => call.arguments[0])).toEqual([
      'popstate',
      'hashchange',
    ]);
    expect(spy.mock.callCount()).toBe(1);

    const disconnect2 = router.connect();

    expect(addEventListenerSpy.mock.callCount()).toBe(2);
    expect(Object.is(disconnect1, disconnect2)).toBe(true);
  });

  test('should preserve trailing slash in URL and location', () => {
    const win = new WindowApiMock('http://localhost/docs');
    const router = new BrowserRouter();
    const disconnect = router.connect({ api: win.api });

    router.navigate('/catalog/');

    expect(win.href).toBe('http://localhost/catalog/');
    expect(router.getLocation().pathname).toBe('/catalog/');
    expect(win.scrollToCalls).toBe(1);

    disconnect();
  });

  test('should keep raw pathname from URL on connect', () => {
    const win = new WindowApiMock('http://localhost/docs/');
    const router = new BrowserRouter();

    const disconnect = router.connect({ api: win.api });

    expect(router.getLocation().pathname).toBe('/docs/');

    disconnect();
  });

  test('should notify but not scroll when only trailing slash changes', () => {
    const win = new WindowApiMock('http://localhost/docs');
    const router = new BrowserRouter();
    const spy = mock.fn();

    router.subscribe(spy);

    const disconnect = router.connect({ api: win.api });

    expect(spy.mock.callCount()).toBe(1);
    spy.mock.resetCalls();

    router.navigate('/docs/');

    expect(win.href).toBe('http://localhost/docs/');
    expect(router.getLocation().pathname).toBe('/docs/');
    expect(spy.mock.callCount()).toBe(1);
    expect(win.scrollToCalls).toBe(0);

    router.navigate('/docs');

    expect(win.href).toBe('http://localhost/docs');
    expect(router.getLocation().pathname).toBe('/docs');
    expect(spy.mock.callCount()).toBe(2);
    expect(win.scrollToCalls).toBe(0);

    disconnect();
  });

  test('should notify subscribers when defaultLocation is a live location object', () => {
    const win = new LiveLocationApiMock('http://localhost/utils/');
    const router = new BrowserRouter({ defaultLocation: win.location });
    const spy = mock.fn();

    router.subscribe(spy);

    const disconnect = router.connect({ api: win.api });

    expect(router.getLocation()).not.toBe(win.location);
    expect(router.getLocation().pathname).toBe('/utils/');
    expect(spy.mock.callCount()).toBe(0);

    router.navigate('/utils/main');

    expect(win.location.pathname).toBe('/utils/main');
    expect(router.getLocation().pathname).toBe('/utils/main');
    expect(router.getLocation()).not.toBe(win.location);
    expect(spy.mock.callCount()).toBe(1);

    disconnect();
  });

  test('should not update router location on cross-origin navigation', () => {
    const win = new NavigationApiMock('http://localhost/docs');
    const router = new BrowserRouter();
    const spy = mock.fn();

    router.subscribe(spy);

    const disconnect = router.connect({ api: win.api });
    spy.mock.resetCalls();

    router.navigate('https://example.com/other');

    expect(win.location.href).toBe('https://example.com/other');
    expect(win.hrefAssignments).toBe(1);
    expect(win.pushStateCalls).toBe(0);
    expect(router.getLocation()).toEqual({
      pathname: '/docs',
      search: '',
      hash: '',
    });
    expect(spy.mock.callCount()).toBe(0);

    disconnect();
  });

  test('should use SPA navigation for root with default basename', () => {
    const win = new NavigationApiMock('https://krutoo.github.io/utils/main');
    const router = new BrowserRouter();
    const spy = mock.fn();

    router.subscribe(spy);

    const disconnect = router.connect({ api: win.api });
    spy.mock.resetCalls();

    router.navigate('/');

    expect(win.hrefAssignments).toBe(0);
    expect(win.pushStateCalls).toBe(1);
    expect(win.href).toBe('https://krutoo.github.io/');
    expect(router.getLocation().pathname).toBe('/');
    expect(spy.mock.callCount()).toBe(1);

    disconnect();
  });

  test('should use SPA navigation inside basename and full navigation outside it', () => {
    const win = new NavigationApiMock('https://krutoo.github.io/showcase/customization');
    const router = new BrowserRouter({ basename: '/showcase/' });
    const spy = mock.fn();

    router.subscribe(spy);

    const disconnect = router.connect({ api: win.api });
    spy.mock.resetCalls();

    router.navigate('/showcase/options');

    expect(win.hrefAssignments).toBe(0);
    expect(win.pushStateCalls).toBe(1);
    expect(win.href).toBe('https://krutoo.github.io/showcase/options');
    expect(router.getLocation().pathname).toBe('/showcase/options');
    expect(spy.mock.callCount()).toBe(1);

    router.navigate('https://krutoo.github.io/utils');

    expect(win.hrefAssignments).toBe(1);
    expect(win.pushStateCalls).toBe(1);
    expect(win.href).toBe('https://krutoo.github.io/utils');
    expect(router.getLocation().pathname).toBe('/showcase/options');
    expect(spy.mock.callCount()).toBe(1);

    router.navigate('https://example.com/showcase/options');

    expect(win.hrefAssignments).toBe(2);
    expect(win.pushStateCalls).toBe(1);
    expect(win.href).toBe('https://example.com/showcase/options');
    expect(router.getLocation().pathname).toBe('/showcase/options');
    expect(spy.mock.callCount()).toBe(1);

    disconnect();
  });

  test('should do full navigation for basename root and prefix-like sibling path', () => {
    const win = new NavigationApiMock('https://krutoo.github.io/showcase/customization');
    const router = new BrowserRouter({ basename: 'showcase' });

    const disconnect = router.connect({ api: win.api });

    router.navigate('/showcase/');

    expect(win.hrefAssignments).toBe(1);
    expect(win.pushStateCalls).toBe(0);
    expect(win.href).toBe('https://krutoo.github.io/showcase/');

    router.navigate('/showcase');

    expect(win.hrefAssignments).toBe(2);
    expect(win.pushStateCalls).toBe(0);
    expect(win.href).toBe('https://krutoo.github.io/showcase');

    router.navigate('/showcase-v2');

    expect(win.hrefAssignments).toBe(3);
    expect(win.pushStateCalls).toBe(0);
    expect(win.href).toBe('https://krutoo.github.io/showcase-v2');

    disconnect();
  });
});
