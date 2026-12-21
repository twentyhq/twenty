import { buildRecordLabelMatchConditions } from 'src/engine/core-modules/record-crud/utils/build-record-label-match-condition.util';

const SAME_LABEL_CONDITION = `LOWER(TRIM(REGEXP_REPLACE("company"."name", '\\s+', ' ', 'g'))) IN (:...labelsToMatch)`;

const buildConditions = ({
  labelsToMatch,
  isLabelInSearchVector = true,
}: {
  labelsToMatch: string[];
  isLabelInSearchVector?: boolean;
}) =>
  buildRecordLabelMatchConditions({
    objectAlias: 'company',
    labelFieldName: 'name',
    searchVectorFieldName: isLabelInSearchVector ? 'searchVector' : undefined,
    labelsToMatch,
  });

describe('buildRecordLabelMatchConditions', () => {
  it('narrows with the search vector and still compares the whole label', () => {
    expect(
      buildConditions({ labelsToMatch: ['acme tools', 'x', '42'] }),
    ).toEqual([
      {
        condition: `"company"."searchVector" @@ (plainto_tsquery('simple', :labelToSearch0) || plainto_tsquery('simple', :labelToSearch1) || plainto_tsquery('simple', :labelToSearch2)) AND ${SAME_LABEL_CONDITION}`,
        parameters: {
          labelsToMatch: ['acme tools', 'x', '42'],
          labelToSearch0: 'acme tools',
          labelToSearch1: 'x',
          labelToSearch2: '42',
        },
      },
    ]);
  });

  it.each([
    ['an accented name', 'société générale'],
    ['a non-Latin name', '北京科技'],
    ['a name the text search parser regroups', '.. acme'],
    ['a name the text search parser drops', '<acme>'],
  ])(
    'compares %s without the search vector, in a condition of its own',
    (_case, label) => {
      expect(buildConditions({ labelsToMatch: ['acme tools', label] })).toEqual(
        [
          {
            condition: `"company"."searchVector" @@ (plainto_tsquery('simple', :labelToSearch0)) AND ${SAME_LABEL_CONDITION}`,
            parameters: {
              labelsToMatch: ['acme tools'],
              labelToSearch0: 'acme tools',
            },
          },
          {
            condition: SAME_LABEL_CONDITION,
            parameters: { labelsToMatch: [label] },
          },
        ],
      );
    },
  );

  it('compares every label without the search vector when the label is not part of it', () => {
    expect(
      buildConditions({
        labelsToMatch: ['acme tools', 'société générale'],
        isLabelInSearchVector: false,
      }),
    ).toEqual([
      {
        condition: SAME_LABEL_CONDITION,
        parameters: { labelsToMatch: ['acme tools', 'société générale'] },
      },
    ]);
  });
});
