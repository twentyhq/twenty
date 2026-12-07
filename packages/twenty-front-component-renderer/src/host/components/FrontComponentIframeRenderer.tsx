import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import { type FrontComponentExecutionContext } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-shared/utils';
import { ThemeProvider } from 'twenty-ui/theme';

import { FrontComponentErrorBox } from '@/host/components/FrontComponentErrorBox';
import { ROOT_CONTAINER_STYLE } from '@/host/constants/RootContainerStyle';
import { FrontComponentConfirmationModalResultEffect } from '@/host/effect-components/FrontComponentConfirmationModalResultEffect';
import { FrontComponentErrorEffect } from '@/host/effect-components/FrontComponentErrorEffect';
import { FrontComponentIframeEffect } from '@/host/effect-components/FrontComponentIframeEffect';
import { FrontComponentSharedRuntimeEffect } from '@/host/effect-components/FrontComponentSharedRuntimeEffect';
import { FrontComponentInitializeHostCommunicationApiEffect } from '@/host/effect-components/FrontComponentInitializeHostCommunicationApiEffect';
import { FrontComponentUpdateContextEffect } from '@/host/effect-components/FrontComponentUpdateContextEffect';
import { FrontComponentUpdateHostCommunicationApiEffect } from '@/host/effect-components/FrontComponentUpdateHostCommunicationApiEffect';
import { FRONT_COMPONENT_HOST_COMMUNICATION_API_NOOP } from '@/host/thread/constants/FrontComponentHostCommunicationApiNoop';
import { type FrontComponentHostCommunicationApi } from '@/types/FrontComponentHostCommunicationApi';
import { type FrontComponentIframeThread } from '@/types/FrontComponentIframeThread';
import { type FrontComponentSources } from '@/types/FrontComponentSources';
import { type SdkClientUrls } from '@/types/SdkClientUrls';

type FrontComponentIframeRendererProps = {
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
  executionContext: FrontComponentExecutionContext;
  frontComponentHostCommunicationApi: FrontComponentHostCommunicationApi;
  onError: (error?: Error) => void;
  colorScheme: 'light' | 'dark';
  sharedRuntimeOrigin?: string;
  loadingFallback?: ReactNode;
  errorFallback?: ReactNode;
};

// The same real-DOM model MCP App hosts impose
export const FrontComponentIframeRenderer = ({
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
  executionContext,
  frontComponentHostCommunicationApi,
  onError,
  colorScheme,
  sharedRuntimeOrigin: sharedRuntimeOriginFromProps,
  loadingFallback,
  errorFallback,
}: FrontComponentIframeRendererProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sharedRuntimeOrigin] = useState(() => {
    const overriddenOrigin = window.localStorage.getItem(
      'FRONT_COMPONENT_SHARED_RUNTIME_ORIGIN',
    );

    if (overriddenOrigin === 'off') {
      return undefined;
    }

    return overriddenOrigin ?? sharedRuntimeOriginFromProps;
  });
  const [thread, setThread] = useState<FrontComponentIframeThread | null>(null);
  const [isRendered, setIsRendered] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isExecutionContextInitialized, setIsExecutionContextInitialized] =
    useState(false);
  const [initialExecutionContext] = useState(executionContext);

  const handleExecutionContextInitialized = useCallback(
    () => setIsExecutionContextInitialized(true),
    [],
  );

  const isReady = isRendered && isExecutionContextInitialized;

  // A crashed build may keep running in its frame; it must not answer an approval until the error resets.
  const activeHostCommunicationApi = useMemo(
    () =>
      isDefined(error)
        ? {
            ...frontComponentHostCommunicationApi,
            answerToolCallApproval:
              FRONT_COMPONENT_HOST_COMMUNICATION_API_NOOP.answerToolCallApproval,
          }
        : frontComponentHostCommunicationApi,
    [error, frontComponentHostCommunicationApi],
  );

  return (
    <div style={ROOT_CONTAINER_STYLE}>
      {isDefined(sharedRuntimeOrigin) ? (
        <FrontComponentSharedRuntimeEffect
          sharedRuntimeOrigin={sharedRuntimeOrigin}
          sharedRuntimeKey={sharedDependenciesUrl ?? 'default'}
          componentUrl={componentUrl}
          onReady={onReady}
          applicationAccessToken={applicationAccessToken}
          apiUrl={apiUrl}
          functionsBaseUrl={functionsBaseUrl}
          sdkClientUrls={sdkClientUrls}
          sharedDependenciesUrl={sharedDependenciesUrl}
          shouldPrefetchSdkClientSources={shouldPrefetchSdkClientSources}
          shouldPrefetchSharedDependenciesSource={
            shouldPrefetchSharedDependenciesSource
          }
          preloadedSourcesPromise={preloadedSourcesPromise}
          applicationVariables={applicationVariables}
          storageNamespace={storageNamespace}
          containerRef={containerRef}
          initialExecutionContext={initialExecutionContext}
          setThread={setThread}
          setIsRendered={setIsRendered}
          setError={setError}
        />
      ) : (
        <FrontComponentIframeEffect
          componentUrl={componentUrl}
          onReady={onReady}
          applicationAccessToken={applicationAccessToken}
          apiUrl={apiUrl}
          functionsBaseUrl={functionsBaseUrl}
          sdkClientUrls={sdkClientUrls}
          sharedDependenciesUrl={sharedDependenciesUrl}
          shouldPrefetchSdkClientSources={shouldPrefetchSdkClientSources}
          shouldPrefetchSharedDependenciesSource={
            shouldPrefetchSharedDependenciesSource
          }
          preloadedSourcesPromise={preloadedSourcesPromise}
          applicationVariables={applicationVariables}
          storageNamespace={storageNamespace}
          containerRef={containerRef}
          initialExecutionContext={initialExecutionContext}
          setThread={setThread}
          setIsRendered={setIsRendered}
          setError={setError}
        />
      )}

      {isDefined(thread) && (
        <>
          <FrontComponentUpdateHostCommunicationApiEffect
            thread={thread}
            frontComponentHostCommunicationApi={activeHostCommunicationApi}
          />
          <FrontComponentInitializeHostCommunicationApiEffect thread={thread} />
          <FrontComponentUpdateContextEffect
            thread={thread}
            executionContext={executionContext}
            onExecutionContextInitialized={handleExecutionContextInitialized}
          />
          <FrontComponentConfirmationModalResultEffect
            thread={thread}
            frontComponentId={executionContext.frontComponentId}
            onError={setError}
          />
        </>
      )}

      {isDefined(error) && (
        <ThemeProvider colorScheme={colorScheme}>
          <FrontComponentErrorEffect error={error} onError={onError} />
          {errorFallback ?? <FrontComponentErrorBox error={error} />}
        </ThemeProvider>
      )}

      {!isDefined(error) && !isReady && loadingFallback}

      <div
        ref={containerRef}
        style={{
          width: '100%',
          // Until it renders, the frame measures itself without taking room from the loading fallback
          height: isReady ? '100%' : 0,
          overflow: isReady ? undefined : 'hidden',
          colorScheme,
          display:
            isDefined(error) && isDefined(errorFallback) ? 'none' : 'block',
        }}
      />
    </div>
  );
};
