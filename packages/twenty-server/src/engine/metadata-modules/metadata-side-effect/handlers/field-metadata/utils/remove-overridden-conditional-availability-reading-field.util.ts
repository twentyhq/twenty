import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { isConditionalAvailabilityReadingField } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/utils/is-conditional-availability-reading-field.util';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';

export const removeOverriddenConditionalAvailabilityReadingField = <
  TOverrideEntry extends {
    conditionalAvailability?: ConditionalEvaluationNode | null;
  },
>({
  metadataName,
  overrides,
  fieldMetadataUniversalIdentifier,
}: {
  metadataName: AllMetadataName;
  overrides: AuthoredOverrides<TOverrideEntry>;
  fieldMetadataUniversalIdentifier: string;
}): AuthoredOverrides<TOverrideEntry> =>
  mapAuthoredOverrideEntries({
    metadataName,
    overrides,
    mapEntry: (overrideEntry) =>
      isConditionalAvailabilityReadingField({
        conditionalAvailability: overrideEntry.conditionalAvailability,
        fieldMetadataUniversalIdentifier,
      })
        ? { ...overrideEntry, conditionalAvailability: undefined }
        : overrideEntry,
  });
