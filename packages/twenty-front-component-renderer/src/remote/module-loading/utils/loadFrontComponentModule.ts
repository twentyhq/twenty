import { rewriteModuleImportSpecifiers } from 'twenty-shared/application';
import { CustomError, isDefined } from 'twenty-shared/utils';

import { buildBlobUrlBySpecifier } from '@/remote/module-loading/utils/buildBlobUrlBySpecifier';
import { createJavaScriptModuleBlobUrl } from '@/remote/module-loading/utils/createJavaScriptModuleBlobUrl';
import { createSdkClientModuleBlobUrls } from '@/remote/module-loading/utils/createSdkClientModuleBlobUrls';
import { revokeSdkClientModuleBlobUrls } from '@/remote/module-loading/utils/revokeSdkClientModuleBlobUrls';
import { type FrontComponentModule } from '@/types/FrontComponentModule';
import { type SdkClientSources } from '@/types/SdkClientSources';
import { containsSharedDependenciesImportSpecifier } from '@/utils/module-imports/containsSharedDependenciesImportSpecifier';

type LoadFrontComponentModuleInput = {
  componentSource: string;
  sdkClientSources?: SdkClientSources;
  sharedDependenciesSource?: string;
  createSharedDependenciesModuleBlobUrl?: (source: string) => Promise<string>;
};

export const loadFrontComponentModule = async ({
  componentSource,
  sdkClientSources,
  sharedDependenciesSource,
  createSharedDependenciesModuleBlobUrl,
}: LoadFrontComponentModuleInput): Promise<FrontComponentModule> => {
  const requiresSharedDependencies =
    containsSharedDependenciesImportSpecifier(componentSource);

  if (requiresSharedDependencies && !isDefined(sharedDependenciesSource)) {
    throw new CustomError(
      'The front component imports its shared dependencies bundle, but none was provided',
      'FRONT_COMPONENT_SHARED_DEPENDENCIES_MISSING',
    );
  }

  const sdkModuleBlobUrls = isDefined(sdkClientSources)
    ? createSdkClientModuleBlobUrls(sdkClientSources)
    : null;

  const sharedDependenciesModuleBlobUrl =
    requiresSharedDependencies && isDefined(sharedDependenciesSource)
      ? isDefined(createSharedDependenciesModuleBlobUrl)
        ? await createSharedDependenciesModuleBlobUrl(sharedDependenciesSource)
        : createJavaScriptModuleBlobUrl(sharedDependenciesSource)
      : null;

  const componentModuleSource = rewriteModuleImportSpecifiers({
    source: componentSource,
    urlBySpecifier: buildBlobUrlBySpecifier({
      sdkModuleBlobUrls,
      sharedDependenciesModuleBlobUrl,
    }),
  });

  const componentModuleBlobUrl = createJavaScriptModuleBlobUrl(
    componentModuleSource,
  );

  try {
    /* @vite-ignore */
    return await import(componentModuleBlobUrl);
  } finally {
    URL.revokeObjectURL(componentModuleBlobUrl);

    if (isDefined(sharedDependenciesModuleBlobUrl)) {
      URL.revokeObjectURL(sharedDependenciesModuleBlobUrl);
    }

    if (isDefined(sdkModuleBlobUrls)) {
      revokeSdkClientModuleBlobUrls(sdkModuleBlobUrls);
    }
  }
};
