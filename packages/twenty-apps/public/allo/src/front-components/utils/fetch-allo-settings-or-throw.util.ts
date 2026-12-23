import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { parseAlloSettings } from 'src/front-components/utils/parse-allo-settings.util';
import { type AlloSettings } from 'src/types/allo-settings.type';

export const fetchAlloSettingsOrThrow = async (): Promise<AlloSettings> => {
  const { findOneApplication } = await new MetadataApiClient().query({
    findOneApplication: {
      __args: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
      applicationVariables: { key: true, value: true },
    },
  });

  return parseAlloSettings(findOneApplication.applicationVariables);
};
