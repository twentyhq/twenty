import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '../shared/i18n';
import { IntersectionObserverStub } from './IntersectionObserverStub';

// office.js loads from Microsoft's CDN at runtime; tests run as a page opened outside Outlook
Object.assign(globalThis, { Office: { context: {} } });

// jsdom has no layout, so it implements neither scrolling nor intersection
Element.prototype.scrollIntoView = () => {};

Object.assign(globalThis, { IntersectionObserver: IntersectionObserverStub });

afterEach(() => {
  cleanup();
  IntersectionObserverStub.instances = [];
  localStorage.clear();
});
