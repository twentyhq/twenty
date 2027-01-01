import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AlloSettings } from 'src/types/allo-settings.type';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

export const fetchAlloSettingsOrThrow = async (): Promise<AlloSettings> => {
  const { findOneApplication } = await new MetadataApiClient().query({
    findOneApplication: {
      __args: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
      applicationVariables: { key: true, value: true },
    },
  });

  return resolveAlloSettings(
    Object.fromEntries(
      findOneApplication.applicationVariables.map(({ key, value }) => [
        key,
        value,
      ]),
    ),
  );
};
