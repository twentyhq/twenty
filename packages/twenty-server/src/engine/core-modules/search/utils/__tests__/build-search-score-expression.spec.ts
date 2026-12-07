import { buildSearchScoreExpression } from 'src/engine/core-modules/search/utils/build-search-score-expression';

const PERSON_LABEL_COLUMNS = [
  '"person"."nameFirstName"',
  '"person"."nameLastName"',
];

describe('buildSearchScoreExpression', () => {
  it('scores every record with the object weight when the search is empty', () => {
    expect(
      buildSearchScoreExpression({
        objectSearchWeight: 0.7,
        labelIdentifierColumnExpressions: ['"note"."title"'],
        searchInput: '   ',
      }),
    ).toEqual({
      expression: 'CAST(:searchScoreWeight AS double precision)',
      parameters: { searchScoreWeight: 0.7 },
    });
  });

  it('passes one label query per search word and an any-word query for the whole record', () => {
    const { parameters } = buildSearchScoreExpression({
      objectSearchWeight: 1,
      labelIdentifierColumnExpressions: PERSON_LABEL_COLUMNS,
      searchInput: ' John   Deere ',
    });

    expect(parameters).toEqual({
      searchScoreWeight: 1,
      searchScoreAnyWord: 'John:* | Deere:*',
      searchScoreLabelWord0: 'John:*',
      searchScoreLabelWord1: 'Deere:*',
    });
  });

  it('adds the share of words found in the label to the bounded text rank, times the weight', () => {
    const { expression } = buildSearchScoreExpression({
      objectSearchWeight: 1,
      labelIdentifierColumnExpressions: PERSON_LABEL_COLUMNS,
      searchInput: 'John Deere',
    });

    const labelTsVector = `to_tsvector('simple', COALESCE(public.unaccent_immutable("person"."nameFirstName"::text), '') || ' ' || COALESCE(public.unaccent_immutable("person"."nameLastName"::text), ''))`;

    expect(expression).toBe(
      `CAST(:searchScoreWeight AS double precision) * (` +
        `(CASE WHEN ${labelTsVector} @@ to_tsquery('simple', public.unaccent_immutable(:searchScoreLabelWord0)) THEN 1 ELSE 0 END + ` +
        `CASE WHEN ${labelTsVector} @@ to_tsquery('simple', public.unaccent_immutable(:searchScoreLabelWord1)) THEN 1 ELSE 0 END)::double precision / 2 + ` +
        `ts_rank("searchVector", to_tsquery('simple', public.unaccent_immutable(:searchScoreAnyWord)), 32)::double precision)`,
    );
  });

  it('escapes tsquery operators in search words', () => {
    const { parameters } = buildSearchScoreExpression({
      objectSearchWeight: 1,
      labelIdentifierColumnExpressions: ['"company"."name"'],
      searchInput: "O'Brien & Co",
    });

    expect(parameters).toMatchObject({
      searchScoreLabelWord0: "O\\'Brien:*",
      searchScoreLabelWord1: '\\&:*',
      searchScoreLabelWord2: 'Co:*',
    });
  });
});
