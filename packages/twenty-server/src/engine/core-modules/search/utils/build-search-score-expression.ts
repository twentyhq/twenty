import { isNonEmptyString } from '@sniptt/guards';

import { formatSearchTerms } from 'src/engine/core-modules/search/utils/format-search-terms';
import { SEARCH_VECTOR_FIELD } from 'src/engine/metadata-modules/search-field-metadata/constants/search-vector-field.constants';

const TS_RANK_BOUNDED_NORMALIZATION = 32;

export const buildSearchScoreExpression = ({
  objectSearchWeight,
  labelIdentifierColumnExpressions,
  searchInput,
}: {
  objectSearchWeight: number;
  labelIdentifierColumnExpressions: string[];
  searchInput: string;
}): { expression: string; parameters: Record<string, string | number> } => {
  const searchWordQueries = searchInput
    .trim()
    .split(/\s+/)
    .filter(isNonEmptyString)
    .map((searchWord) => formatSearchTerms(searchWord));

  const weightExpression = 'CAST(:searchScoreWeight AS double precision)';

  if (searchWordQueries.length === 0) {
    return {
      expression: weightExpression,
      parameters: { searchScoreWeight: objectSearchWeight },
    };
  }

  const labelTsVectorExpression = `to_tsvector('simple', ${labelIdentifierColumnExpressions
    .map(
      (columnExpression) =>
        `COALESCE(public.unaccent_immutable(${columnExpression}::text), '')`,
    )
    .join(` || ' ' || `)})`;

  const labelWordMatchExpressions = searchWordQueries.map(
    (_, index) =>
      `CASE WHEN ${labelTsVectorExpression} @@ to_tsquery('simple', public.unaccent_immutable(:searchScoreLabelWord${index})) THEN 1 ELSE 0 END`,
  );

  const labelMatchExpression = `(${labelWordMatchExpressions.join(' + ')})::double precision / ${searchWordQueries.length}`;

  const textMatchExpression = `ts_rank("${SEARCH_VECTOR_FIELD.name}", to_tsquery('simple', public.unaccent_immutable(:searchScoreAnyWord)), ${TS_RANK_BOUNDED_NORMALIZATION})::double precision`;

  return {
    expression: `${weightExpression} * (${labelMatchExpression} + ${textMatchExpression})`,
    parameters: {
      searchScoreWeight: objectSearchWeight,
      searchScoreAnyWord: searchWordQueries.join(' | '),
      ...Object.fromEntries(
        searchWordQueries.map((searchWordQuery, index) => [
          `searchScoreLabelWord${index}`,
          searchWordQuery,
        ]),
      ),
    },
  };
};
