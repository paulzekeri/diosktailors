import { afterEach, describe, expect, it, vi } from 'vitest';

import { goBack } from '../navigation';

describe('goBack', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('uses the fallback route when React Router history index is 0 even if window.history.length > 1', () => {
    vi.stubGlobal('window', {
      history: { length: 5, state: { idx: 0 } },
      location: { pathname: '/income', search: '' },
      setTimeout: globalThis.setTimeout.bind(globalThis),
    });

    const navigate = vi.fn();
    goBack(navigate, '/home');

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/home', { replace: true });
  });

  it('uses the fallback route when history.state is null', () => {
    vi.stubGlobal('window', {
      history: { length: 3, state: null },
      location: { pathname: '/income', search: '' },
      setTimeout: globalThis.setTimeout.bind(globalThis),
    });

    const navigate = vi.fn();
    goBack(navigate, '/home');

    expect(navigate).toHaveBeenCalledWith('/home', { replace: true });
  });

  it('calls navigate(-1) when an in-app back entry exists and stays silent once route changes', () => {
    vi.useFakeTimers();
    const loc = { pathname: '/income', search: '' };
    vi.stubGlobal('window', {
      history: { length: 3, state: { idx: 2 } },
      location: loc,
      setTimeout: globalThis.setTimeout.bind(globalThis),
    });

    const navigate = vi.fn(() => {
      loc.pathname = '/home';
    });
    goBack(navigate, '/home');

    expect(navigate).toHaveBeenCalledWith(-1);
    vi.advanceTimersByTime(120);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('falls back to the fallback route if navigate(-1) leaves the user on the same route', () => {
    vi.useFakeTimers();
    const loc = { pathname: '/income', search: '' };
    vi.stubGlobal('window', {
      history: { length: 3, state: { idx: 1 } },
      location: loc,
      setTimeout: globalThis.setTimeout.bind(globalThis),
    });

    const navigate = vi.fn();
    goBack(navigate, '/home');

    expect(navigate).toHaveBeenCalledWith(-1);
    vi.advanceTimersByTime(120);
    expect(navigate).toHaveBeenCalledWith('/home', { replace: true });
  });
});
