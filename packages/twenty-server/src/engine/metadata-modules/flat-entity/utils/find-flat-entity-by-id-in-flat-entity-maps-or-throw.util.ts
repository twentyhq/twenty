import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';

export type FindFlatEntityByIdInFlatEntityMapsOrThrowArgs<
  T extends SyncableFlatEntity,
> = {
  flatEntityMaps: Pick<
    FlatEntityMaps<T>,
    'byUniversalIdentifier' | 'universalIdentifierById'
  >;
  flatEntityId: string;
};
export const findFlatEntityByIdInFlatEntityMapsOrThrow = <
  T extends SyncableFlatEntity,
>(
  args: FindFlatEntityByIdInFlatEntityMapsOrThrowArgs<T>,
): T => {
  const flatEntity = findFlatEntityByIdInFlatEntityMaps(args);

  if (!isDefined(flatEntity)) {
    throw new FlatEntityMapsException(
      t`Could not find flat entity in maps`,
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
    );
  }

  return flatEntity;
};
