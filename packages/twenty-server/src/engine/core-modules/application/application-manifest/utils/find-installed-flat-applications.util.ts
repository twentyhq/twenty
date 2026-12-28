import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

// The standard and workspace custom applications are part of every workspace
export const findInstalledFlatApplications = ({
  flatApplicationMaps,
  workspaceCustomFlatApplication,
}: {
  flatApplicationMaps: FlatApplicationCacheMaps;
  workspaceCustomFlatApplication: Pick<FlatApplication, 'id'>;
}): FlatApplication[] =>
  Object.values(flatApplicationMaps.byId)
    .filter(isDefined)
    .filter(
      (flatApplication) =>
        !isDefined(flatApplication.deletedAt) &&
        !isOAuthOnlyApplication(flatApplication) &&
        flatApplication.id !== workspaceCustomFlatApplication.id &&
        flatApplication.universalIdentifier !==
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    );
