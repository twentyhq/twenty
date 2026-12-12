import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';

export const findMarketplaceFlatApplications = ({
  flatApplicationMaps,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>;
  workspaceCustomApplicationUniversalIdentifier: string;
}): FlatApplication[] =>
  Object.values(flatApplicationMaps.byId)
    .filter(isDefined)
    .filter(
      (flatApplication) =>
        !isDefined(flatApplication.deletedAt) &&
        flatApplication.universalIdentifier !==
          workspaceCustomApplicationUniversalIdentifier &&
        flatApplication.universalIdentifier !==
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER &&
        flatApplication.sourceType !==
          ApplicationRegistrationSourceType.OAUTH_ONLY,
    );
