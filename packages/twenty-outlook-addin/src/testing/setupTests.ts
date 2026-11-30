import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '../shared/i18n';

// office.js loads from Microsoft's CDN at runtime; tests run as a page opened outside Outlook
globalThis.Office = {
  context: {},
} as unknown as typeof Office;

// jsdom has no layout, so it does not implement scrolling
Element.prototype.scrollIntoView = () => {};

afterEach(() => {
  cleanup();
  localStorage.clear();
});
