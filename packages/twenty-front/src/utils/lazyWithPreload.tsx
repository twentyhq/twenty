import { type ComponentType, createElement } from 'react';

import { checkIfItsAViteStylesheetPreloadError } from '@/error-handler/utils/checkIfItsAViteStylesheetPreloadError';

type LoadState<TProps extends object> =
  | { status: 'idle' }
  | { status: 'pending'; promise: Promise<void> }
  | { status: 'loaded'; component: ComponentType<TProps> }
  | { status: 'failed'; error: unknown };

export type PreloadableComponent<TProps extends object = object> =
  ComponentType<TProps> & {
    preload: () => Promise<boolean>;
  };

type LazyWithPreload = {
  (
    loader: () => Promise<{ default: ComponentType }>,
  ): PreloadableComponent<object>;
  <TProps extends object>(
    loader: () => Promise<{ default: ComponentType<TProps> }>,
  ): PreloadableComponent<TProps>;
};

export const lazyWithPreload: LazyWithPreload = <TProps extends object>(
  loader: () => Promise<{ default: ComponentType<TProps> }>,
): PreloadableComponent<TProps> => {
  let loadState: LoadState<TProps> = { status: 'idle' };

  const startLoading = (
    getFailedLoadState: (error: unknown) => LoadState<TProps>,
  ): Promise<void> => {
    if (loadState.status === 'pending') {
      return loadState.promise;
    }

    if (loadState.status !== 'idle') {
      return Promise.resolve();
    }

    try {
      const promise = loader().then(
        (loadedModule) => {
          loadState = { status: 'loaded', component: loadedModule.default };
        },
        (error) => {
          loadState = getFailedLoadState(error);
        },
      );

      loadState = { status: 'pending', promise };

      return promise;
    } catch (error) {
      loadState = getFailedLoadState(error);

      return Promise.resolve();
    }
  };

  const preload = async () => {
    // A failed preload goes back to idle so that rendering loads it again,
    // while a failed render load is kept and thrown, which ends the retries.
    // Vite never requests a failed stylesheet twice: retrying renders unstyled
    await startLoading((error) =>
      checkIfItsAViteStylesheetPreloadError(error)
        ? { status: 'failed', error }
        : { status: 'idle' },
    );

    return loadState.status === 'loaded';
  };

  const PreloadableComponent: ComponentType<TProps> = (props) => {
    if (loadState.status === 'failed') {
      throw loadState.error;
    }

    if (loadState.status === 'loaded') {
      return createElement(loadState.component, props);
    }

    throw startLoading((error) => ({ status: 'failed', error }));
  };

  return Object.assign(PreloadableComponent, { preload });
};
