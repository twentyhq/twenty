import {
  type ExpressionFieldDescriptor,
  FieldMetadataType,
} from 'twenty-shared/types';

import { fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-conditional-availability-expression-to-node-or-throw.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';

const EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER = 'employees-field';

const HEADCOUNT_FIELD: ExpressionFieldDescriptor = {
  name: 'headcount',
  type: FieldMetadataType.NUMBER,
  universalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
};

const SAVED_RULE = {
  type: 'COMPARISON' as const,
  operator: 'GREATER_THAN' as const,
  left: {
    type: 'FIELD' as const,
    record: 'currentRecord',
    fieldUniversalIdentifier: EMPLOYEES_FIELD_UNIVERSAL_IDENTIFIER,
  },
  right: { type: 'LITERAL' as const, value: 10 },
};

const convert = ({
  expression,
  fields = [HEADCOUNT_FIELD],
}: {
  expression: string;
  fields?: ExpressionFieldDescriptor[];
}) => {
  const existingAllFlatEntityMaps = createEmptyAllFlatEntityMaps();

  for (const { name, type, universalIdentifier } of fields) {
    existingAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
      universalIdentifier
    ] = getFlatFieldMetadataMock({
      universalIdentifier,
      name,
      type,
      objectMetadataId: 'company-id',
      applicationId: 'workspace-application-id',
    });
  }

  return fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow({
    expression,
    metadataName: 'pageLayoutTab',
    fields,
    entityLabel: 'Overview',
    savedConditionalAvailability: SAVED_RULE,
    ownerFlatApplication: { id: 'owner-application-id' },
    existingAllFlatEntityMaps,
  });
};

describe('fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow', () => {
  it('should keep the saved rule when the manifest names a field outside the app by its old name', () => {
    expect(convert({ expression: 'currentRecord.employees > 10' })).toEqual(
      SAVED_RULE,
    );
  });

  it('should read the field that now has the name when the old name is taken again', () => {
    const newEmployeesField = {
      name: 'employees',
      type: FieldMetadataType.NUMBER,
      universalIdentifier: 'new-employees-field',
    };

    expect(
      convert({
        expression: 'currentRecord.employees > 10',
        fields: [HEADCOUNT_FIELD, newEmployeesField],
      }),
    ).toEqual({
      ...SAVED_RULE,
      left: {
        ...SAVED_RULE.left,
        fieldUniversalIdentifier: newEmployeesField.universalIdentifier,
      },
    });
  });

  it.each(['currentRecord.employees > 5', 'employees > 10'])(
    'should refuse a rule the manifest changed beyond the field name: %s',
    (expression) => {
      expect(() => convert({ expression })).toThrow(
        'pageLayoutTab "Overview" has an invalid visibility rule',
      );
    },
  );

  it('should refuse the saved rule when the field it reads no longer exists', () => {
    expect(() =>
      convert({ expression: 'currentRecord.employees > 10', fields: [] }),
    ).toThrow('Unknown field "employees"');
  });
});
