import { afterEach, expect, it, vi } from 'vitest';
import { clusterPrefix, loginReturnPath } from './cluster';
import {
  clearSessionMarker,
  hasSessionMarker,
  setSessionMarker,
} from './session';

afterEach(() => vi.unstubAllGlobals());

it('pins requests and sign-in markers to the cluster in the tab URL', async () => {
  const location = {
    origin: 'https://portal.test',
    pathname: '/c/spark/console/nodes',
  };
  vi.stubGlobal('window', { location });
  const markers = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => markers.get(k) ?? null,
    setItem: (k: string, v: string) => markers.set(k, v),
    removeItem: (k: string) => markers.delete(k),
  });
  const fetcher = vi.fn(async () => Response.json({ nodes: [] }));
  vi.stubGlobal('fetch', fetcher);
  const { listNodes } = await import('./api');
  setSessionMarker();
  await listNodes();
  location.pathname = '/c/lynxon/console/login';
  expect(hasSessionMarker()).toBe(false);
  setSessionMarker();
  await listNodes();
  clearSessionMarker();
  location.pathname = '/c/spark/console/nodes';
  expect(hasSessionMarker()).toBe(true);
  expect(fetcher.mock.calls.map((call) => (call as unknown[])[0])).toEqual([
    '/c/spark/listNodes',
    '/c/lynxon/listNodes',
  ]);
  expect(loginReturnPath('/c/lynxon/console/')).toBeUndefined();
  expect(loginReturnPath('/c/spark/console/../elsewhere')).toBeUndefined();
  expect(loginReturnPath('/c/spark/console/nodes?q=1#tab')).toBe(
    '/c/spark/console/nodes?q=1#tab',
  );
  expect(clusterPrefix('/console/nodes')).toBe('');
});
