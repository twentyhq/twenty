import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AircallSettings } from 'src/types/aircall-settings.type';
import { resolveAircallSettings } from 'src/utils/resolve-aircall-settings.util';

export const fetchAircallSettingsOrThrow =
  async (): Promise<AircallSettings> => {
    const { findOneApplication } = await new MetadataApiClient().query({
      findOneApplication: {
        __args: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
        applicationVariables: { key: true, value: true },
      },
    });

    return resolveAircallSettings(
      Object.fromEntries(
        findOneApplication.applicationVariables.map(({ key, value }) => [
          key,
          value,
        ]),
      ),
    );
  };
