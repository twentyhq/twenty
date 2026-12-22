import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const getOperandSegmentLabels = (
  timeZoneAbbreviationSuffix: string,
): Partial<Record<ViewFilterOperand, string>> => ({
  [ViewFilterOperand.IS]: t`is`,
  [ViewFilterOperand.IS_RELATIVE]: t`is`,
  [ViewFilterOperand.IS_NOT]: t`is not`,
  [ViewFilterOperand.CONTAINS]: t`contains`,
  [ViewFilterOperand.DOES_NOT_CONTAIN]: t`doesn't contain`,
  [ViewFilterOperand.GREATER_THAN_OR_EQUAL]: '≥',
  [ViewFilterOperand.LESS_THAN_OR_EQUAL]: '≤',
  [ViewFilterOperand.IS_BEFORE]: t`is before`,
  [ViewFilterOperand.IS_AFTER]: t`is after or equal`,
  [ViewFilterOperand.IS_BETWEEN]: t`is between`,
  [ViewFilterOperand.IS_NOT_NULL]: t`is not null`,
  [ViewFilterOperand.IS_EMPTY]: t`is empty`,
  [ViewFilterOperand.IS_NOT_EMPTY]: t`is not empty`,
  [ViewFilterOperand.IS_IN_PAST]: t`is in past`,
  [ViewFilterOperand.IS_IN_FUTURE]: t`is in future`,
  [ViewFilterOperand.IS_TODAY]: t`is today${timeZoneAbbreviationSuffix}`,
});

export const getOperandSegmentLabel = ({
  operand,
  timeZoneAbbreviation,
}: {
  operand: ViewFilterOperand | null | undefined;
  timeZoneAbbreviation?: string | null;
}) => {
  if (!isDefined(operand)) {
    return '';
  }

  const timeZoneAbbreviationSuffix = isNonEmptyString(timeZoneAbbreviation)
    ? ` (${timeZoneAbbreviation})`
    : '';

  return getOperandSegmentLabels(timeZoneAbbreviationSuffix)[operand] ?? '';
};
