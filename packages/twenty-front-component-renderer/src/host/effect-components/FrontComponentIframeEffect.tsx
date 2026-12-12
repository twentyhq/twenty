import { type RefObject, useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type FrontComponentExecutionContext } from 'twenty-sdk/front-component';

import { fetchFrontComponentSources } from '@/host/component-source/utils/fetchFrontComponentSources';
import { buildHostFetchPolicyFromFrontComponentUrls } from '@/host/fetch/utils/buildHostFetchPolicyFromFrontComponentUrls';
import { createHostFetchEnforcingPolicy } from '@/host/fetch/utils/createHostFetchEnforcingPolicy';
import { createFrontComponentIframe } from '@/host/iframe/utils/createFrontComponentIframe';
import { createFrontComponentIframeHostThread } from '@/host/iframe/utils/createFrontComponentIframeHostThread';
import { dispatchFrontComponentIframeKeyDown } from '@/host/iframe/utils/dispatchFrontComponentIframeKeyDown';
import { buildFrontComponentStorageSnapshots } from '@/host/storage/utils/buildFrontComponentStorageSnapshots';
import { FRONT_COMPONENT_IFRAME_DOCUMENT } from '@/remote/iframe/generated/frontComponentIframeDocument';
import { createFrontComponentSandboxMessageHandler } from '@/remote/sandbox/utils/createFrontComponentSandboxMessageHandler';
import { type FrontComponentIframeThread } from '@/types/FrontComponentIframeThread';
import { type FrontComponentSources } from '@/types/FrontComponentSources';
import { type SdkClientUrls } from '@/types/SdkClientUrls';
import { isFrontComponentForwardedKeyDown } from '@/utils/isFrontComponentForwardedKeyDown';

type FrontComponentIframeEffectProps = {
  containerRef: RefObject<HTMLDivElement | null>;
  componentUrl: string;
  onReady?: () => void;
  applicationAccessToken?: string;
  apiUrl?: string;
  functionsBaseUrl?: string;
  sdkClientUrls?: SdkClientUrls;
  sharedDependenciesUrl?: string;
  shouldPrefetchSdkClientSources?: boolean;
  shouldPrefetchSharedDependenciesSource?: boolean;
  preloadedSourcesPromise?: Promise<FrontComponentSources | undefined>;
  applicationVariables?: Record<string, string>;
  storageNamespace?: string;
  initialExecutionContext: FrontComponentExecutionContext;
  setThread: (thread: FrontComponentIframeThread | null) => void;
  setIsRendered: (isRendered: boolean) => void;
  setError: (error: Error | null) => void;
};

export const FrontComponentIframeEffect = ({
  containerRef,
  componentUrl,
  onReady,
  applicationAccessToken,
  apiUrl,
  functionsBaseUrl,
  sdkClientUrls,
  sharedDependenciesUrl,
  shouldPrefetchSdkClientSources,
  shouldPrefetchSharedDependenciesSource,
  preloadedSourcesPromise,
  applicationVariables,
  storageNamespace,
  initialExecutionContext,
  setThread,
  setIsRendered,
  setError,
}: FrontComponentIframeEffectProps) => {
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const container = containerRef.current;

    if (!isDefined(container)) {
      return;
    }

    setError(null);
    setIsRendered(false);

    const iframe = createFrontComponentIframe({
      iframeDocument: FRONT_COMPONENT_IFRAME_DOCUMENT,
      title: initialExecutionContext.frontComponentId,
    });

    const channel = new MessageChannel();

    const hostFetchPolicy = buildHostFetchPolicyFromFrontComponentUrls({
      componentUrl,
      apiUrl,
      functionsBaseUrl,
      sdkClientUrls,
      sharedDependenciesUrl,
    });

    const thread = createFrontComponentIframeHostThread({
      hostMessagePort: channel.port1,
      hostFetch: createHostFetchEnforcingPolicy(hostFetchPolicy),
      resizeIframe: (contentHeight) => {
        iframe.style.height = `${contentHeight}px`;
      },
      forwardKeyDown: (keyDown) => {
        if (isFrontComponentForwardedKeyDown(keyDown)) {
          dispatchFrontComponentIframeKeyDown({ iframe, keyDown });
        }
      },
    });

    const handleIframeMessage = createFrontComponentSandboxMessageHandler({
      sandboxIframe: iframe,
      workerMessagePort: channel.port2,
      onSandboxError: setError,
    });

    window.addEventListener('message', handleIframeMessage);
    container.append(iframe);

    setThread(thread);

    let isCancelled = false;

    const resolveComponentSourceAndRender = async () => {
      try {
        const { componentSource, sdkClientSources, sharedDependenciesSource } =
          (await preloadedSourcesPromise) ??
          (await fetchFrontComponentSources({
            componentUrl,
            sdkClientUrls,
            sharedDependenciesUrl,
            applicationAccessToken,
            shouldPrefetchSdkClientSources,
            shouldPrefetchSharedDependenciesSource,
          }));

        if (isCancelled) {
          return;
        }

        await thread.imports.render({
          componentUrl,
          componentSource,
          applicationAccessToken,
          apiUrl,
          functionsBaseUrl,
          sdkClientSources,
          sharedDependenciesSource,
          hostFetchOrigins: hostFetchPolicy.allowedOrigins,
          applicationVariables,
          initialExecutionContext,
          storageSnapshots: isDefined(storageNamespace)
            ? buildFrontComponentStorageSnapshots(storageNamespace)
            : undefined,
        });

        if (!isCancelled) {
          setIsRendered(true);
          onReadyRef.current?.();
        }
      } catch (error) {
        if (!isCancelled) {
          setError(error instanceof Error ? error : new Error(String(error)));
        }
      }
    };

    resolveComponentSourceAndRender();

    return () => {
      isCancelled = true;
      window.removeEventListener('message', handleIframeMessage);
      setThread(null);
      channel.port1.close();
      iframe.remove();
    };
  }, [
    containerRef,
    componentUrl,
    applicationAccessToken,
    apiUrl,
    functionsBaseUrl,
    sdkClientUrls,
    sharedDependenciesUrl,
    shouldPrefetchSdkClientSources,
    shouldPrefetchSharedDependenciesSource,
    preloadedSourcesPromise,
    applicationVariables,
    storageNamespace,
    initialExecutionContext,
    setThread,
    setIsRendered,
    setError,
  ]);

  return null;
};
