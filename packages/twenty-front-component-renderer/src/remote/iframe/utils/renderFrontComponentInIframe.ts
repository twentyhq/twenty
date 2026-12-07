import { isDefined } from 'twenty-shared/utils';

import { frontComponentStorageBridges } from '@/polyfills/storage/states/frontComponentStorageBridges';
import { appendFrontComponentContainer } from '@/remote/document/utils/appendFrontComponentContainer';
import { seedFrontComponentExecutionContext } from '@/remote/environment/utils/seedFrontComponentExecutionContext';
import { setFrontComponentEnvironmentVariablesFromRenderContext } from '@/remote/environment/utils/setFrontComponentEnvironmentVariablesFromRenderContext';
import { installHostFetchProxy } from '@/remote/fetch-proxy/utils/installHostFetchProxy';
import { loadFrontComponentModule } from '@/remote/module-loading/utils/loadFrontComponentModule';
import { createSharedDependenciesShimModuleBlobUrl } from '@/remote/shared-runtime/utils/createSharedDependenciesShimModuleBlobUrl';
import { getFrontComponentSharedRuntimeFrameName } from '@/remote/shared-runtime/utils/getFrontComponentSharedRuntimeFrameName';
import { type FrontComponentRenderContext } from '@/types/FrontComponentRenderContext';
import { type HostFetchFunction } from '@/types/HostFetchFunction';

export const renderFrontComponentInIframe = async ({
  renderContext,
  hostFetch,
}: {
  renderContext: FrontComponentRenderContext;
  hostFetch: HostFetchFunction;
}): Promise<void> => {
  installHostFetchProxy(hostFetch, renderContext.hostFetchOrigins ?? []);
  setFrontComponentEnvironmentVariablesFromRenderContext(renderContext);

  if (isDefined(renderContext.initialExecutionContext)) {
    seedFrontComponentExecutionContext(renderContext.initialExecutionContext);
  }

  if (isDefined(renderContext.storageSnapshots)) {
    frontComponentStorageBridges.localStorage.seed(
      renderContext.storageSnapshots.localStorage,
    );
    frontComponentStorageBridges.sessionStorage.seed(
      renderContext.storageSnapshots.sessionStorage,
    );
  }

  const sharedRuntimeFrameName = getFrontComponentSharedRuntimeFrameName();

  const componentModule = await loadFrontComponentModule({
    componentSource: renderContext.componentSource,
    sdkClientSources: renderContext.sdkClientSources,
    sharedDependenciesSource: renderContext.sharedDependenciesSource,
    createSharedDependenciesModuleBlobUrl: isDefined(sharedRuntimeFrameName)
      ? (sharedDependenciesSource) =>
          createSharedDependenciesShimModuleBlobUrl({
            runtimeFrameName: sharedRuntimeFrameName,
            sharedDependenciesSource,
          })
      : undefined,
  });

  await componentModule.default(
    appendFrontComponentContainer(),
    renderContext.componentProps,
  );
};
