/**
 * Dev-only surfaces: the component gallery and the demo-data reset.
 *
 * Off in a production export unless the build is made with
 * `EXPO_PUBLIC_SHOW_DEV=1` (Expo inlines `EXPO_PUBLIC_*` at build time). The P9
 * demo build sets that flag so the client can still open the design system; the
 * shipping build in P16 will not.
 */
export const showDevTools = __DEV__ || process.env.EXPO_PUBLIC_SHOW_DEV === '1';
