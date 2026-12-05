// The URL identifies a tab's fleet, including after a reload or a deep link.
export function clusterPrefix(
  path = globalThis.window?.location.pathname ?? '',
) {
  return /^\/c\/[a-z0-9-]+(?=\/console(?:\/|$))/.exec(path)?.[0] ?? '';
}

export function consolePath() {
  return `${clusterPrefix()}/console`;
}

export function gatewayUrl() {
  return window.location.origin + clusterPrefix();
}

export function loginReturnPath(value: unknown): string | undefined {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//')
  )
    return;
  const url = new URL(value, window.location.origin);
  const base = consolePath();
  if (
    url.origin === window.location.origin &&
    (url.pathname === base || url.pathname.startsWith(base + '/'))
  ) {
    return url.pathname + url.search + url.hash;
  }
}
