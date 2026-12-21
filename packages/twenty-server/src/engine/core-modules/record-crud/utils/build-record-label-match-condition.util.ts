import { isDefined } from 'twenty-shared/utils';

import { isRecordLabelFindableBySearchVector } from 'src/engine/core-modules/record-crud/utils/is-record-label-findable-by-search-vector.util';

type RecordLabelMatchCondition = {
  condition: string;
  parameters: Record<string, string | string[]>;
};

export const buildRecordLabelMatchConditions = ({
  objectAlias,
  labelFieldName,
  searchVectorFieldName,
  labelsToMatch,
}: {
  objectAlias: string;
  labelFieldName: string;
  searchVectorFieldName: string | undefined;
  labelsToMatch: string[];
}): RecordLabelMatchCondition[] => {
  const sameLabelCondition = `LOWER(TRIM(REGEXP_REPLACE("${objectAlias}"."${labelFieldName}", '\\s+', ' ', 'g'))) IN (:...labelsToMatch)`;

  const labelsFindableBySearchVector = isDefined(searchVectorFieldName)
    ? labelsToMatch.filter(isRecordLabelFindableBySearchVector)
    : [];
  const otherLabels = labelsToMatch.filter(
    (label) => !labelsFindableBySearchVector.includes(label),
  );

  const labelSearchQueries = labelsFindableBySearchVector.map(
    (_label, index) => `plainto_tsquery('simple', :labelToSearch${index})`,
  );

  return [
    ...(labelsFindableBySearchVector.length > 0
      ? [
          {
            condition: `"${objectAlias}"."${searchVectorFieldName}" @@ (${labelSearchQueries.join(' || ')}) AND ${sameLabelCondition}`,
            parameters: {
              labelsToMatch: labelsFindableBySearchVector,
              ...Object.fromEntries(
                labelsFindableBySearchVector.map((label, index) => [
                  `labelToSearch${index}`,
                  label,
                ]),
              ),
            },
          },
        ]
      : []),
    ...(otherLabels.length > 0
      ? [
          {
            condition: sameLabelCondition,
            parameters: { labelsToMatch: otherLabels },
          },
        ]
      : []),
  ];
};
