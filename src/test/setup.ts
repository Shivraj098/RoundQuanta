import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

/**
 * React Testing Library only registers automatic cleanup when it can detect a
 * global `afterEach` hook. Vitest keeps globals disabled in this project, so
 * register cleanup explicitly to isolate every test's rendered DOM.
 */
afterEach(() => {
  cleanup();
});
