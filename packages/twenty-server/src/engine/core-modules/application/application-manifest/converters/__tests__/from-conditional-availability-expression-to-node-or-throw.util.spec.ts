import { FieldMetadataType } from 'twenty-shared/types';

import { fromConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-expression-to-node-or-throw.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';

const OWNER_APPLICATION = { id: 'owner-application-id' };

const SAVED_RULE = {
  type: 'COMPARISON' as const,
  operator: 'GREATER_THAN' as const,
  left: {
    type: 'FIELD' as const,
    record: 'currentRecord',
    fieldUniversalIdentifier: 'employees',
  },
  right: { type: 'LITERAL' as const, value: 10 },
};

const convert = (expression: string) => {
  const existingAllFlatEntityMaps = createEmptyAllFlatEntityMaps();

  existingAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier.employees =
    getFlatFieldMetadataMock({
      universalIdentifier: 'employees',
      name: 'headcount',
      type: FieldMetadataType.NUMBER,
      objectMetadataId: 'company-id',
      applicationId: 'other-application-id',
    });

  return fromConditionalAvailabilityExpressionToNodeOrThrow({
    expression,
    metadataName: 'pageLayoutTab',
    fields: [
      {
        name: 'headcount',
        type: FieldMetadataType.NUMBER,
        universalIdentifier: 'employees',
      },
    ],
    entityLabel: 'Overview',
    savedConditionalAvailability: SAVED_RULE,
    existingApplicationState: {
      ownerFlatApplication: OWNER_APPLICATION,
      existingAllFlatEntityMaps,
    },
  });
};

describe('fromConditionalAvailabilityExpressionToNodeOrThrow', () => {
  it('should read the rule with the current field names', () => {
    expect(convert('currentRecord.headcount > 10')).toEqual(SAVED_RULE);
  });

  it('should keep the saved rule when the workspace renamed a field the manifest still names', () => {
    expect(convert('currentRecord.employees > 10')).toEqual(SAVED_RULE);
  });

  it('should refuse a rule the manifest changed otherwise', () => {
    expect(() => convert('currentRecord.employees > 5')).toThrow(
      'has an invalid visibility rule',
    );
  });
});
