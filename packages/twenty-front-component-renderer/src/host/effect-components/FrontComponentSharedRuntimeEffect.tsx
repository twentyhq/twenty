import { type RefObject, useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type FrontComponentExecutionContext } from 'twenty-sdk/front-component';

import { fetchFrontComponentSources } from '@/host/component-source/utils/fetchFrontComponentSources';
import { buildHostFetchPolicyFromFrontComponentUrls } from '@/host/fetch/utils/buildHostFetchPolicyFromFrontComponentUrls';
import { createHostFetchEnforcingPolicy } from '@/host/fetch/utils/createHostFetchEnforcingPolicy';
import { createFrontComponentIframeHostThread } from '@/host/iframe/utils/createFrontComponentIframeHostThread';
import { dispatchFrontComponentIframeKeyDown } from '@/host/iframe/utils/dispatchFrontComponentIframeKeyDown';
import { buildFrontComponentStorageSnapshots } from '@/host/storage/utils/buildFrontComponentStorageSnapshots';
import { acquireFrontComponentSharedRuntime } from '@/host/iframe/utils/acquireFrontComponentSharedRuntime';
import { createFrontComponentSandboxMessageHandler } from '@/remote/sandbox/utils/createFrontComponentSandboxMessageHandler';
import { type FrontComponentIframeThread } from '@/types/FrontComponentIframeThread';
import { type FrontComponentSources } from '@/types/FrontComponentSources';
import { type SdkClientUrls } from '@/types/SdkClientUrls';
import { isFrontComponentForwardedKeyDown } from '@/utils/isFrontComponentForwardedKeyDown';

type FrontComponentSharedRuntimeEffectProps = {
  containerRef: RefObject<HTMLDivElement | null>;
  sharedRuntimeOrigin: string;
  sharedRuntimeKey: string;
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

export const FrontComponentSharedRuntimeEffect = ({
  containerRef,
  sharedRuntimeOrigin,
  sharedRuntimeKey,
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
}: FrontComponentSharedRuntimeEffectProps) => {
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

    const sharedRuntime = acquireFrontComponentSharedRuntime({
      sharedRuntimeOrigin,
      sharedRuntimeKey,
    });

    const iframe = document.createElement('iframe');

    iframe.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads',
    );
    iframe.title = initialExecutionContext.frontComponentId;
    iframe.style.display = 'block';
    iframe.style.width = '100%';
    iframe.style.height = '0';
    iframe.style.minHeight = '100%';
    iframe.style.border = 'none';
    iframe.src = `${sharedRuntimeOrigin}/front-component-shell/surface.html#runtime=${sharedRuntime.frameName}`;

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
      sharedRuntime.release();
      setThread(null);
      channel.port1.close();
      iframe.remove();
    };
  }, [
    containerRef,
    sharedRuntimeOrigin,
    sharedRuntimeKey,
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
