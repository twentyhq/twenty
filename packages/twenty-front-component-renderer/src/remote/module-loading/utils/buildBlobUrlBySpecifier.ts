import { type SdkClientUrls } from '@/types/SdkClientUrls';
import {
  FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER,
  SDK_CLIENT_IMPORT_SPECIFIERS,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export const buildBlobUrlBySpecifier = ({
  sdkModuleBlobUrls,
  sharedDependenciesModuleBlobUrl,
}: {
  sdkModuleBlobUrls: SdkClientUrls | null;
  sharedDependenciesModuleBlobUrl: string | null;
}): Record<string, string> => ({
  ...(isDefined(sdkModuleBlobUrls)
    ? {
        [SDK_CLIENT_IMPORT_SPECIFIERS.core]: sdkModuleBlobUrls.core,
        [SDK_CLIENT_IMPORT_SPECIFIERS.metadata]: sdkModuleBlobUrls.metadata,
      }
    : {}),
  ...(isDefined(sharedDependenciesModuleBlobUrl)
    ? {
        [FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER]:
          sharedDependenciesModuleBlobUrl,
      }
    : {}),
});
