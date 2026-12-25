import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isFieldMetadataOptionActive } from 'twenty-shared/utils';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

// The getting-started handover workflow treats CUSTOMER as won. Only
// advertise that convention for the original opportunity stage options.
const STANDARD_STAGES = [
  ['20202020-8e01-4afd-9c39-d2063097587a', 'NEW', 'New'],
  ['20202020-e685-4671-ac32-26d304dacb6e', 'SCREENING', 'Screening'],
  ['20202020-dde9-4acc-b5ca-f6531a8ecb4a', 'MEETING', 'Meeting'],
  ['20202020-696e-4f6b-91bc-f413e9b2f654', 'PROPOSAL', 'Proposal'],
  ['20202020-0bb5-4a6f-a8b2-774bbad21104', 'CUSTOMER', 'Customer'],
] as const;

export const isStandardOpportunityStage = ({
  field,
  options,
}: {
  field: FlatFieldMetadata;
  options: FlatFieldMetadata['options'];
}): boolean =>
  field.universalIdentifier ===
    STANDARD_OBJECTS.opportunity.fields.stage.universalIdentifier &&
  field.objectMetadataUniversalIdentifier ===
    STANDARD_OBJECTS.opportunity.universalIdentifier &&
  field.type === FieldMetadataType.SELECT &&
  field.isActive &&
  field.name === 'stage' &&
  options?.length === STANDARD_STAGES.length &&
  STANDARD_STAGES.every(([id, value, label]) =>
    options.some(
      (option) =>
        option.id === id &&
        option.value === value &&
        option.label === label &&
        isFieldMetadataOptionActive(option),
    ),
  );
