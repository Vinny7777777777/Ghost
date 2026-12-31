/**
 * Public surface of the content health domain, consumed by the admin shell
 * (clients/admin/src/routes.tsx). Everything else in this domain is internal.
 */

// A lazy entry, not a component re-export: the shell mounts this behind
// `lazy:`/`lazy()`, so a static re-export would pull the chunk into the shell bundle.
export const lazyContentHealthScreen = () => import('./content-health');
