import { buildNpmRegistryPackage } from 'test/integration/metadata/suites/application/utils/build-npm-registry-package.util';
import {
  type NpmRegistryStub,
  stubNpmRegistry,
} from 'test/integration/metadata/suites/application/utils/stub-npm-registry.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type Manifest } from 'twenty-shared/application';

import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

export const stubNpmApplicationPackage = async ({
  packageName,
  version,
  manifest,
}: {
  packageName: string;
  version: string;
  manifest: Manifest;
}): Promise<NpmRegistryStub> =>
  stubNpmRegistry(
    await buildNpmRegistryPackage({
      registryBaseUrl: getAppProviderByClassName<TwentyConfigService>(
        'TwentyConfigService',
      )
        .get('APP_REGISTRY_URL')
        .replace(/\/$/, ''),
      packageName,
      version,
      manifestJson: JSON.stringify(manifest),
    }),
  );
