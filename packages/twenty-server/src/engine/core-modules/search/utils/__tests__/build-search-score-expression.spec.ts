import { buildSearchScoreExpression } from 'src/engine/core-modules/search/utils/build-search-score-expression';

const LABEL_TS_VECTOR = `to_tsvector('simple', COALESCE(public.unaccent_immutable("name"), ''))`;

describe('buildSearchScoreExpression', () => {
  it('scores every record with the object weight when the search is empty', () => {
    expect(
      buildSearchScoreExpression({
        objectSearchWeight: 0.7,
        labelTsVectorExpression: LABEL_TS_VECTOR,
        searchInput: '   ',
      }),
    ).toEqual({
      expression: 'CAST(:searchScoreWeight AS double precision)',
      parameters: { searchScoreWeight: 0.7 },
    });
  });

  it('passes one label query per search word', () => {
    const { parameters } = buildSearchScoreExpression({
      objectSearchWeight: 1,
      labelTsVectorExpression: LABEL_TS_VECTOR,
      searchInput: ' John   Deere ',
    });

    expect(parameters).toEqual({
      searchScoreWeight: 1,
      searchScoreLabelWord0: 'John:*',
      searchScoreLabelWord1: 'Deere:*',
    });
  });

  it('builds the label vector once and adds the share of words found in it to the bounded text rank, times the weight', () => {
    const { expression } = buildSearchScoreExpression({
      objectSearchWeight: 1,
      labelTsVectorExpression: LABEL_TS_VECTOR,
      searchInput: 'John Deere',
    });

    expect(expression).toBe(
      `CAST(:searchScoreWeight AS double precision) * (` +
        `(SELECT CASE WHEN "searchScoreLabel"."vector" @@ (SELECT to_tsquery('simple', public.unaccent_immutable(:searchScoreLabelWord0))) THEN 1 ELSE 0 END + ` +
        `CASE WHEN "searchScoreLabel"."vector" @@ (SELECT to_tsquery('simple', public.unaccent_immutable(:searchScoreLabelWord1))) THEN 1 ELSE 0 END ` +
        `FROM (SELECT ${LABEL_TS_VECTOR} AS "vector" OFFSET 0) AS "searchScoreLabel")::double precision / 2 + ` +
        `ts_rank("searchVector", (SELECT to_tsquery('simple', public.unaccent_immutable(:searchTermsOr))), 32)::double precision)`,
    );
  });

  it('matches only the first five search words against the label', () => {
    const { expression, parameters } = buildSearchScoreExpression({
      objectSearchWeight: 1,
      labelTsVectorExpression: LABEL_TS_VECTOR,
      searchInput: 'one two three four five six seven',
    });

    expect(Object.keys(parameters)).toEqual([
      'searchScoreWeight',
      'searchScoreLabelWord0',
      'searchScoreLabelWord1',
      'searchScoreLabelWord2',
      'searchScoreLabelWord3',
      'searchScoreLabelWord4',
    ]);
    expect(expression).toContain('::double precision / 5 + ');
  });

  it('escapes tsquery operators in search words', () => {
    const { parameters } = buildSearchScoreExpression({
      objectSearchWeight: 1,
      labelTsVectorExpression: LABEL_TS_VECTOR,
      searchInput: "O'Brien & Co",
    });

    expect(parameters).toMatchObject({
      searchScoreLabelWord0: "O\\'Brien:*",
      searchScoreLabelWord1: '\\&:*',
      searchScoreLabelWord2: 'Co:*',
    });
  });
});
