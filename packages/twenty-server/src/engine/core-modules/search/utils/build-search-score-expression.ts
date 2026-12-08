import { isNonEmptyString } from '@sniptt/guards';

import { formatSearchTerms } from 'src/engine/core-modules/search/utils/format-search-terms';
import { SEARCH_VECTOR_FIELD } from 'src/engine/metadata-modules/search-field-metadata/constants/search-vector-field.constants';

const TS_RANK_BOUNDED_NORMALIZATION = 32;

const MAX_LABEL_MATCH_SEARCH_WORDS = 5;

export const buildSearchScoreExpression = ({
  objectSearchWeight,
  labelTsVectorExpression,
  searchInput,
}: {
  objectSearchWeight: number;
  labelTsVectorExpression: string;
  searchInput: string;
}): { expression: string; parameters: Record<string, string | number> } => {
  const labelSearchWordQueries = searchInput
    .trim()
    .split(/\s+/)
    .filter(isNonEmptyString)
    .slice(0, MAX_LABEL_MATCH_SEARCH_WORDS)
    .map((searchWord) => formatSearchTerms(searchWord));

  const weightExpression = 'CAST(:searchScoreWeight AS double precision)';

  if (labelSearchWordQueries.length === 0) {
    return {
      expression: weightExpression,
      parameters: { searchScoreWeight: objectSearchWeight },
    };
  }

  const labelWordMatchExpressions = labelSearchWordQueries.map(
    (_, index) =>
      `CASE WHEN "searchScoreLabel"."vector" @@ (SELECT to_tsquery('simple', public.unaccent_immutable(:searchScoreLabelWord${index}))) THEN 1 ELSE 0 END`,
  );

  // OFFSET 0 stops Postgres from inlining the label vector into every word check
  const labelMatchExpression = `(SELECT ${labelWordMatchExpressions.join(' + ')} FROM (SELECT ${labelTsVectorExpression} AS "vector" OFFSET 0) AS "searchScoreLabel")::double precision / ${labelSearchWordQueries.length}`;

  const textMatchExpression = `ts_rank("${SEARCH_VECTOR_FIELD.name}", (SELECT to_tsquery('simple', public.unaccent_immutable(:searchTermsOr))), ${TS_RANK_BOUNDED_NORMALIZATION})::double precision`;

  return {
    expression: `${weightExpression} * (${labelMatchExpression} + ${textMatchExpression})`,
    parameters: {
      searchScoreWeight: objectSearchWeight,
      ...Object.fromEntries(
        labelSearchWordQueries.map((searchWordQuery, index) => [
          `searchScoreLabelWord${index}`,
          searchWordQuery,
        ]),
      ),
    },
  };
};
