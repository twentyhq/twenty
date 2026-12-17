import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { OVERRIDE_PROPERTIES_BOUND_TO_OWNER_PROPERTY_BY_METADATA_NAME } from 'src/engine/metadata-modules/overrides/constants/override-properties-bound-to-owner-property-by-metadata-name.constant';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';
import { WORKSPACE_LOCAL_STATE_PROPERTIES } from 'src/engine/metadata-modules/overrides/constants/workspace-local-state-properties.constant';

export const preserveApplicationLocalMetadataState = <TEntity extends object>({
  metadataName,
  existingEntity,
  manifestEntity,
}: {
  metadataName: AllMetadataName;
  existingEntity: TEntity;
  manifestEntity: TEntity;
}): TEntity => {
  const existingEntityRecord = existingEntity as Record<string, unknown>;
  const mergedEntityRecord = { ...manifestEntity } as Record<string, unknown>;
  const supportsOverrides = ['overrides', 'universalOverrides'].some(
    (property) =>
      property in existingEntityRecord && property in mergedEntityRecord,
  );

  if (!supportsOverrides) {
    return manifestEntity;
  }

  for (const property of WORKSPACE_LOCAL_STATE_PROPERTIES) {
    if (property in existingEntityRecord && property in mergedEntityRecord) {
      mergedEntityRecord[property] = existingEntityRecord[property];
    }
  }

  const boundProperties =
    OVERRIDE_PROPERTIES_BOUND_TO_OWNER_PROPERTY_BY_METADATA_NAME[metadataName];

  if (
    isDefined(boundProperties) &&
    isDefined(mergedEntityRecord.universalOverrides) &&
    existingEntityRecord[boundProperties.ownerProperty] !==
      mergedEntityRecord[boundProperties.ownerProperty]
  ) {
    mergedEntityRecord.universalOverrides = mapAuthoredOverrideEntries({
      metadataName,
      overrides: mergedEntityRecord.universalOverrides as AuthoredOverrides<
        Record<string, unknown>
      >,
      mapEntry: (entry) =>
        Object.fromEntries(
          Object.entries(entry).filter(
            ([property]) =>
              !boundProperties.overrideProperties.includes(property),
          ),
        ),
    });
  }

  return mergedEntityRecord as TEntity;
};
