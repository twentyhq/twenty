import { isDefined } from 'twenty-shared/utils';

import { frontComponentStorageBridges } from '@/polyfills/storage/states/frontComponentStorageBridges';
import { appendFrontComponentContainer } from '@/remote/document/utils/appendFrontComponentContainer';
import { applyFrontComponentDocumentColorScheme } from '@/remote/document/utils/applyFrontComponentDocumentColorScheme';
import { getFrontComponentColorScheme } from '@/remote/environment/utils/getFrontComponentColorScheme';
import { seedFrontComponentExecutionContext } from '@/remote/environment/utils/seedFrontComponentExecutionContext';
import { setFrontComponentEnvironmentVariablesFromRenderContext } from '@/remote/environment/utils/setFrontComponentEnvironmentVariablesFromRenderContext';
import { installHostFetchProxy } from '@/remote/fetch-proxy/utils/installHostFetchProxy';
import { loadFrontComponentModule } from '@/remote/module-loading/utils/loadFrontComponentModule';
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

  // A context update may have landed while sources loaded, and seeding keeps it
  applyFrontComponentDocumentColorScheme(getFrontComponentColorScheme());

  if (isDefined(renderContext.storageSnapshots)) {
    frontComponentStorageBridges.localStorage.seed(
      renderContext.storageSnapshots.localStorage,
    );
    frontComponentStorageBridges.sessionStorage.seed(
      renderContext.storageSnapshots.sessionStorage,
    );
  }

  const componentModule = await loadFrontComponentModule({
    componentSource: renderContext.componentSource,
    sdkClientSources: renderContext.sdkClientSources,
    sharedDependenciesSource: renderContext.sharedDependenciesSource,
  });

  await componentModule.default(
    appendFrontComponentContainer(),
    renderContext.componentProps,
  );
};
