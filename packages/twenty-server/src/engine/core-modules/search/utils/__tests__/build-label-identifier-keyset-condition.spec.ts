import { buildLabelIdentifierKeysetCondition } from 'src/engine/core-modules/search/utils/build-label-identifier-keyset-condition';
import { buildLabelIdentifierSortExpressions } from 'src/engine/core-modules/search/utils/build-label-identifier-sort-expressions';

describe('buildLabelIdentifierKeysetCondition', () => {
  const labelIdentifierSortExpressions = buildLabelIdentifierSortExpressions({
    objectNameSingular: 'person',
    labelIdentifierColumns: ['nameFirstName', 'nameLastName'],
  });

  it('should compare the label sort keys and id as one row value', () => {
    expect(
      buildLabelIdentifierKeysetCondition({
        objectNameSingular: 'person',
        labelIdentifierSortExpressions,
        lastLabelIdentifierValues: ['José', null],
        lastRecordId: 'record-id',
      }),
    ).toEqual({
      condition: `("person"."nameFirstName" IS NULL, COALESCE("person"."nameFirstName"::text, ''), "person"."nameLastName" IS NULL, COALESCE("person"."nameLastName"::text, ''), "person"."id") > (:lastLabelIdentifierSortValue0, :lastLabelIdentifierSortValue1, :lastLabelIdentifierSortValue2, :lastLabelIdentifierSortValue3, :lastRecordId)`,
      parameters: {
        lastLabelIdentifierSortValue0: false,
        lastLabelIdentifierSortValue1: 'José',
        lastLabelIdentifierSortValue2: true,
        lastLabelIdentifierSortValue3: '',
        lastRecordId: 'record-id',
      },
    });
  });

  it('should return undefined when results are not ordered by label', () => {
    expect(
      buildLabelIdentifierKeysetCondition({
        objectNameSingular: 'person',
        labelIdentifierSortExpressions: [],
        lastLabelIdentifierValues: ['José', 'García'],
        lastRecordId: 'record-id',
      }),
    ).toBeUndefined();
  });

  it('should return undefined when the cursor has no label values for the object', () => {
    expect(
      buildLabelIdentifierKeysetCondition({
        objectNameSingular: 'person',
        labelIdentifierSortExpressions,
        lastLabelIdentifierValues: [],
        lastRecordId: 'record-id',
      }),
    ).toBeUndefined();
  });
});
