import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import {
  type Manifest,
  type RequiredApplicationManifest,
} from 'twenty-shared/application';

export const buildManifestWithRequiredApplications = ({
  appId,
  roleId,
  displayName,
  requiredApplications,
}: {
  appId: string;
  roleId: string;
  displayName: string;
  requiredApplications?: unknown;
}): Manifest => {
  const baseManifest = buildBaseManifest({ appId, roleId });

  return {
    ...baseManifest,
    application: {
      ...baseManifest.application,
      displayName,
      // Crafted manifests skip the SDK's types and validation
      requiredApplications:
        requiredApplications as RequiredApplicationManifest[],
    },
  };
};
