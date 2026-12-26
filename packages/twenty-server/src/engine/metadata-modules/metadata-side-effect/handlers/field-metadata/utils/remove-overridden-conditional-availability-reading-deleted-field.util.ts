import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { isConditionalAvailabilityReadingDeletedField } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/utils/is-conditional-availability-reading-deleted-field.util';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';

export const removeOverriddenConditionalAvailabilityReadingDeletedField = <
  TOverrideEntry extends {
    conditionalAvailability?: ConditionalEvaluationNode | null;
  },
>({
  metadataName,
  overrides,
  deletedFieldMetadataUniversalIdentifiers,
}: {
  metadataName: AllMetadataName;
  overrides: AuthoredOverrides<TOverrideEntry>;
  deletedFieldMetadataUniversalIdentifiers: Set<string>;
}): AuthoredOverrides<TOverrideEntry> =>
  mapAuthoredOverrideEntries({
    metadataName,
    overrides,
    mapEntry: (overrideEntry) =>
      isConditionalAvailabilityReadingDeletedField({
        conditionalAvailability: overrideEntry.conditionalAvailability,
        deletedFieldMetadataUniversalIdentifiers,
      })
        ? { ...overrideEntry, conditionalAvailability: undefined }
        : overrideEntry,
  });
