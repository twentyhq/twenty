import { type AllMetadataName } from 'twenty-shared/metadata';
import { type FormatRecordSerializedRelationProperties } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { type OverrideRelationIdentifierResolver } from 'src/engine/metadata-modules/overrides/types/override-relation-identifier-resolver.type';
import { fromOverridesToUniversalOverrides } from 'src/engine/metadata-modules/overrides/utils/from-overrides-to-universal-overrides.util';
import { omitOverridesWithMissingRelations } from 'src/engine/metadata-modules/overrides/utils/omit-overrides-with-missing-relations.util';

export const fromEntityOverridesToFlatEntityOverrides = <
  TOverrides extends object,
>({
  metadataName,
  overrides: entityOverrides,
  resolveUniversalIdentifier,
}: {
  metadataName: AllMetadataName;
  overrides: AuthoredOverrides<TOverrides> | null | undefined;
  resolveUniversalIdentifier: OverrideRelationIdentifierResolver;
}): {
  overrides: AuthoredOverrides<TOverrides> | null;
  universalOverrides: AuthoredOverrides<
    FormatRecordSerializedRelationProperties<TOverrides>
  > | null;
} => {
  const overrides = isDefined(entityOverrides)
    ? omitOverridesWithMissingRelations({
        metadataName,
        overrides: entityOverrides,
        relationKey: 'foreignKey',
        resolveIdentifier: resolveUniversalIdentifier,
      })
    : null;

  return {
    overrides,
    universalOverrides: fromOverridesToUniversalOverrides({
      metadataName,
      overrides,
      resolveUniversalIdentifier,
    }),
  };
};
