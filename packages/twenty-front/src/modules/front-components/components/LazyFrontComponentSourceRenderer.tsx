import { type ComponentProps } from 'react';
import { type FrontComponentSourceRenderer } from 'twenty-front-component-renderer';

import { lazyWithPreload } from '~/utils/lazyWithPreload';

export const LazyFrontComponentSourceRenderer = lazyWithPreload<
  ComponentProps<typeof FrontComponentSourceRenderer>
>(() =>
  import('twenty-front-component-renderer').then((module) => ({
    default: module.FrontComponentSourceRenderer,
  })),
);
