import { buildLabelIdentifierSortExpressions } from 'src/engine/core-modules/search/utils/build-label-identifier-sort-expressions';

describe('buildLabelIdentifierSortExpressions', () => {
  it('should build a null flag and a coalesced value per column', () => {
    expect(
      buildLabelIdentifierSortExpressions({
        objectNameSingular: 'person',
        labelIdentifierColumns: ['nameFirstName', 'nameLastName'],
      }),
    ).toEqual([
      '"person"."nameFirstName" IS NULL',
      `COALESCE("person"."nameFirstName"::text, '')`,
      '"person"."nameLastName" IS NULL',
      `COALESCE("person"."nameLastName"::text, '')`,
    ]);
  });

  it('should return no expressions without columns', () => {
    expect(
      buildLabelIdentifierSortExpressions({
        objectNameSingular: 'person',
        labelIdentifierColumns: [],
      }),
    ).toEqual([]);
  });
});
