import { isNull } from '@sniptt/guards';

import { type LabelIdentifierValues } from 'src/engine/core-modules/search/types/label-identifier-values.type';

export const buildLabelIdentifierKeysetCondition = ({
  objectNameSingular,
  labelIdentifierSortExpressions,
  lastLabelIdentifierValues,
  lastRecordId,
}: {
  objectNameSingular: string;
  labelIdentifierSortExpressions: string[];
  lastLabelIdentifierValues: LabelIdentifierValues;
  lastRecordId: string;
}): { condition: string; parameters: Record<string, unknown> } | undefined => {
  const lastLabelIdentifierSortValues = lastLabelIdentifierValues.flatMap(
    (value) => [isNull(value), value ?? ''],
  );

  if (
    labelIdentifierSortExpressions.length === 0 ||
    lastLabelIdentifierSortValues.length !==
      labelIdentifierSortExpressions.length
  ) {
    return undefined;
  }

  const sortValueParameters = Object.fromEntries(
    lastLabelIdentifierSortValues.map((value, index) => [
      `lastLabelIdentifierSortValue${index}`,
      value,
    ]),
  );

  const columns = [
    ...labelIdentifierSortExpressions,
    `"${objectNameSingular}"."id"`,
  ];

  const placeholders = [
    ...Object.keys(sortValueParameters).map(
      (parameterName) => `:${parameterName}`,
    ),
    ':lastRecordId',
  ];

  return {
    condition: `(${columns.join(', ')}) > (${placeholders.join(', ')})`,
    parameters: { ...sortValueParameters, lastRecordId },
  };
};
