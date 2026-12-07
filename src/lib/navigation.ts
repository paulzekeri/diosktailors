import type { NavigateFunction } from 'react-router-dom';

/**
 * A back action that always leaves the current page.
 * In iframes, refreshed tabs, or deep links, `window.history.length` can be > 1
 * even when React Router's own history index (`history.state.idx`) is 0.
 */
export function goBack(navigate: NavigateFunction, fallback: string): void {
  if (typeof window === 'undefined') {
    navigate(fallback, { replace: true });
    return;
  }

  const state = window.history.state as { idx?: unknown } | null;
  const routerIndex = typeof state?.idx === 'number' ? state.idx : 0;

  if (routerIndex <= 0) {
    navigate(fallback, { replace: true });
    return;
  }

  const before = `${window.location.pathname}${window.location.search}`;
  navigate(-1);

  window.setTimeout(() => {
    const after = `${window.location.pathname}${window.location.search}`;
    if (after === before) {
      navigate(fallback, { replace: true });
    }
  }, 100);
}

export function openExternalUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.click();
}
