/**
 * Set required env vars before any test imports (lib/env.mjs validates at import time).
 */
process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
process.env.NEXT_PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.example.com';
process.env.SITE_URL = process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL;
process.env.R2_ENDPOINT = process.env.R2_ENDPOINT ?? 'https://fake-r2.example.com';
process.env.R2_DOMAIN = process.env.R2_DOMAIN ?? 'https://fake-r2.example.com';
process.env.R2_BUCKET = process.env.R2_BUCKET ?? 'test-bucket';
process.env.R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID ?? 'test-key';
process.env.R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY ?? 'test-secret';

import '@testing-library/jest-dom/vitest';

// jsdom's canvas getContext is a "not implemented" stub that logs an error. pele
// probes it to measure text and falls back to built-in metrics when it returns
// null, which is also what happens on the server.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
}

// jsdom does not implement matchMedia; components that read prefers-color-scheme need it.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}
