import { type AllMetadataName } from 'twenty-shared/metadata';
import { type FormatRecordSerializedRelationProperties } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { type OverrideRelationIdentifierResolver } from 'src/engine/metadata-modules/overrides/types/override-relation-identifier-resolver.type';
import { mapOverridesRelationIdentifiers } from 'src/engine/metadata-modules/overrides/utils/map-overrides-relation-identifiers.util';

export const fromOverridesToUniversalOverrides = <TOverrides extends object>({
  metadataName,
  overrides,
  resolveUniversalIdentifier,
}: {
  metadataName: AllMetadataName;
  overrides: AuthoredOverrides<TOverrides> | null | undefined;
  resolveUniversalIdentifier: OverrideRelationIdentifierResolver;
}): AuthoredOverrides<
  FormatRecordSerializedRelationProperties<TOverrides>
> | null =>
  isDefined(overrides)
    ? mapOverridesRelationIdentifiers<
        TOverrides,
        FormatRecordSerializedRelationProperties<TOverrides>
      >({
        metadataName,
        overrides,
        sourceKey: 'foreignKey',
        targetKey: 'universalForeignKey',
        resolveIdentifier: resolveUniversalIdentifier,
      })
    : null;
