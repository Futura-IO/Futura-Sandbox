/**
 * The real credential is the httpOnly session cookie — page code can never
 * read it, which is the point (XSS cannot steal it). This localStorage flag
 * is a worthless-to-attackers hint that a session probably exists, so the
 * router guard can skip rendering protected pages without a network round
 * trip. The daemon never sees it; the 401 interceptor in api.ts is the
 * actual arbiter of session validity.
 */
import { clusterPrefix } from './cluster';

const markerKey = () => 'dormice.console.signed-in' + clusterPrefix();

export function hasSessionMarker(): boolean {
  return localStorage.getItem(markerKey()) !== null;
}

export function setSessionMarker(): void {
  localStorage.setItem(markerKey(), '1');
}

export function clearSessionMarker(): void {
  localStorage.removeItem(markerKey());
}
