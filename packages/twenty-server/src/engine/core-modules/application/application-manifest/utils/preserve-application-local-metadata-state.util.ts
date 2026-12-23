import omit from 'lodash.omit';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { OVERRIDE_PROPERTIES_BOUND_TO_OWNER_PROPERTY_BY_METADATA_NAME } from 'src/engine/metadata-modules/overrides/constants/override-properties-bound-to-owner-property-by-metadata-name.constant';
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
  const { universalOverrides } = mergedEntityRecord;

  if (
    isDefined(boundProperties) &&
    isPlainObject(universalOverrides) &&
    existingEntityRecord[boundProperties.ownerProperty] !==
      mergedEntityRecord[boundProperties.ownerProperty]
  ) {
    mergedEntityRecord.universalOverrides = mapAuthoredOverrideEntries({
      metadataName,
      overrides: universalOverrides,
      mapEntry: (entry) =>
        isPlainObject(entry)
          ? omit(entry, boundProperties.overrideProperties)
          : entry,
    });
  }

  return mergedEntityRecord as TEntity;
};
