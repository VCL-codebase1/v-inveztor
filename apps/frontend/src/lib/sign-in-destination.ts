export function accountDestination(
  path: '/profile' | '/forgot-password',
  requestHost: string | null,
  configuredOrigin: string | undefined,
) {
  const origin = configuredOrigin ? URL.parse(configuredOrigin) : null;
  const host = requestHost ? URL.parse(`http://${requestHost}`) : null;
  if (
    origin &&
    (origin.protocol === 'http:' || origin.protocol === 'https:') &&
    (origin.hostname === '127.0.0.1' || origin.hostname === 'localhost') &&
    origin.hostname === host?.hostname &&
    origin.pathname === '/' &&
    !origin.username &&
    !origin.password &&
    !origin.search &&
    !origin.hash
  ) {
    return new URL(path, origin).href;
  }

  // An ingress can serve the account pages on the same origin as the frontend.
  // Host-only session cookies are never shared with another hostname.
  return path;
}
