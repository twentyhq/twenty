import { isDefined } from 'twenty-shared/utils';

import { isRecordLabelFindableBySearchVector } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/is-record-label-findable-by-search-vector.util';

type RecordLabelMatchCondition = {
  condition: string;
  parameters: Record<string, string | string[]>;
};

export const buildRecordLabelMatchCondition = ({
  objectAlias,
  labelFieldName,
  searchVectorFieldName,
  labelsToMatch,
}: {
  objectAlias: string;
  labelFieldName: string;
  searchVectorFieldName: string | undefined;
  labelsToMatch: string[];
}): RecordLabelMatchCondition => {
  const sameLabelCondition = `LOWER(TRIM(REGEXP_REPLACE("${objectAlias}"."${labelFieldName}", '\\s+', ' ', 'g'))) IN (:...labelsToMatch)`;

  if (
    !isDefined(searchVectorFieldName) ||
    !labelsToMatch.every(isRecordLabelFindableBySearchVector)
  ) {
    return { condition: sameLabelCondition, parameters: { labelsToMatch } };
  }

  const labelSearchQueries = labelsToMatch.map(
    (_label, index) => `plainto_tsquery('simple', :labelToSearch${index})`,
  );

  return {
    condition: `"${objectAlias}"."${searchVectorFieldName}" @@ (${labelSearchQueries.join(' || ')}) AND ${sameLabelCondition}`,
    parameters: {
      labelsToMatch,
      ...Object.fromEntries(
        labelsToMatch.map((label, index) => [`labelToSearch${index}`, label]),
      ),
    },
  };
};
