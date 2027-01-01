import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ALL_OVERRIDABLE_PROPERTIES_BY_METADATA_NAME } from 'src/engine/metadata-modules/overrides/constants/all-overridable-properties-by-metadata-name.constant';
import { type OverrideAuthorReadContext } from 'src/engine/metadata-modules/overrides/types/override-author-context.type';
import {
  type OverridableFlatEntity,
  resolveEffectiveFlatEntityProperty,
} from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

export const resolveEffectiveFlatEntity = <
  TFlatEntity extends OverridableFlatEntity,
>({
  metadataName,
  flatEntity,
  authorContext,
}: {
  metadataName: AllMetadataName;
  flatEntity: TFlatEntity;
  authorContext?: Pick<
    OverrideAuthorReadContext,
    'workspaceCustomApplicationUniversalIdentifier'
  >;
}): TFlatEntity => {
  if (!isDefined(flatEntity.overrides)) {
    return flatEntity;
  }

  const overridableProperties: readonly string[] =
    ALL_OVERRIDABLE_PROPERTIES_BY_METADATA_NAME[metadataName];

  return {
    ...flatEntity,
    ...Object.fromEntries(
      overridableProperties.map((property) => [
        property,
        resolveEffectiveFlatEntityProperty({
          metadataName,
          flatEntity,
          property: property as never,
          authorContext,
        }),
      ]),
    ),
  };
};
