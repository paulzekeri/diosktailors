/**
 * Dev-only surfaces: the component gallery and the demo-data reset.
 */
const metaEnv = (import.meta as unknown as { env?: { DEV?: boolean; VITE_SHOW_DEV?: string } }).env;
export const showDevTools = Boolean(metaEnv?.DEV) || metaEnv?.VITE_SHOW_DEV === '1';
