import { buildRecordLabelMatchCondition } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/build-record-label-match-condition.util';

const SAME_LABEL_CONDITION = `LOWER(TRIM(REGEXP_REPLACE("company"."name", '\\s+', ' ', 'g'))) IN (:...labelsToMatch)`;

const buildCondition = (
  labelsToMatch: string[],
  { isLabelInSearchVector } = { isLabelInSearchVector: true },
) =>
  buildRecordLabelMatchCondition({
    objectAlias: 'company',
    labelFieldName: 'name',
    searchVectorFieldName: isLabelInSearchVector ? 'searchVector' : undefined,
    labelsToMatch,
  });

describe('buildRecordLabelMatchCondition', () => {
  it('narrows with the search vector and still compares the whole label', () => {
    expect(buildCondition(['acme tools', 'x', '42'])).toEqual({
      condition: `"company"."searchVector" @@ (plainto_tsquery('simple', :labelToSearch0) || plainto_tsquery('simple', :labelToSearch1) || plainto_tsquery('simple', :labelToSearch2)) AND ${SAME_LABEL_CONDITION}`,
      parameters: {
        labelsToMatch: ['acme tools', 'x', '42'],
        labelToSearch0: 'acme tools',
        labelToSearch1: 'x',
        labelToSearch2: '42',
      },
    });
  });

  it.each([
    ['an accented name', 'société générale'],
    ['a non-Latin name', '北京科技'],
    ['a name the text search parser regroups', '.. acme'],
    ['a name the text search parser drops', '<acme>'],
  ])(
    'compares every label without the search vector when the batch holds %s',
    (_case, label) => {
      expect(buildCondition(['acme tools', label])).toEqual({
        condition: SAME_LABEL_CONDITION,
        parameters: { labelsToMatch: ['acme tools', label] },
      });
    },
  );

  it('compares without the search vector when the label is not part of it', () => {
    expect(
      buildCondition(['acme tools'], { isLabelInSearchVector: false }),
    ).toEqual({
      condition: SAME_LABEL_CONDITION,
      parameters: { labelsToMatch: ['acme tools'] },
    });
  });
});
