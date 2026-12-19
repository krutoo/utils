/**
 * This script will affect tests runtime to simulate browser environment.
 * It should be imported before any tests.
 * Files like `{name}.web.test.{ext}` will be run with browser environment simulation.
 */
import { after, afterEach, before } from 'node:test';

if (process.env.NODE_TEST_CONTEXT) {
  const { GlobalRegistrator } = await import('@happy-dom/global-registrator');

  before(async context => {
    if (!context.filePath?.match(/\.web\.test\.(ts|tsx)$/)) {
      return;
    }

    GlobalRegistrator.register({
      url: 'http://localhost:8080',
    });

    // dynamic import because https://github.com/capricorn86/happy-dom/issues/1636#issuecomment-2568308938
    const { configure } = await import('@testing-library/react');

    configure({ testIdAttribute: 'data-marker' });
  });

  after(async () => {
    if (GlobalRegistrator.isRegistered) {
      await GlobalRegistrator.unregister();
    }
  });

  afterEach(async () => {
    // dynamic import because https://github.com/capricorn86/happy-dom/issues/1636#issuecomment-2568308938
    const { cleanup } = await import('@testing-library/react');

    cleanup();
  });
}
