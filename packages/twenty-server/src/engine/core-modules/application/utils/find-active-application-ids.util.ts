import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';

export const findActiveApplicationIds = (
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>,
): string[] =>
  Object.values(flatApplicationMaps.byId)
    .filter(isDefined)
    .filter(({ deletedAt }) => !isDefined(deletedAt))
    .map(({ id }) => id);
