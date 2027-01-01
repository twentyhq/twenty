import { isUndefined } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { type FormatRecordSerializedRelationProperties } from 'twenty-shared/types';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { fromUniversalOverridesToOverrides } from 'src/engine/metadata-modules/overrides/utils/from-universal-overrides-to-overrides.util';

export const fromUniversalOverridesUpdateToOverridesUpdate = <
  TOverrides extends object,
>({
  metadataName,
  universalOverrides,
  allFlatEntityMaps,
}: {
  metadataName: AllMetadataName;
  universalOverrides:
    | AuthoredOverrides<FormatRecordSerializedRelationProperties<TOverrides>>
    | null
    | undefined;
  allFlatEntityMaps: AllFlatEntityMaps;
}): { overrides?: AuthoredOverrides<TOverrides> | null } => {
  if (isUndefined(universalOverrides)) {
    return {};
  }

  return {
    overrides: fromUniversalOverridesToOverrides<TOverrides>({
      metadataName,
      universalOverrides,
      allFlatEntityMaps,
    }),
  };
};
