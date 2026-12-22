import { t } from '@lingui/core/macro';
import { ViewFilterOperand } from 'twenty-shared/types';

import { getTimeZoneAbbreviationSuffix } from '@/object-record/object-filter-dropdown/utils/getTimeZoneAbbreviationSuffix';

export const getOperandSegmentLabel = ({
  operand,
  timeZoneAbbreviation,
}: {
  operand: ViewFilterOperand;
  timeZoneAbbreviation?: string | null;
}) => {
  const timeZoneAbbreviationSuffix =
    getTimeZoneAbbreviationSuffix(timeZoneAbbreviation);

  switch (operand) {
    case ViewFilterOperand.IS:
    case ViewFilterOperand.IS_RELATIVE:
      return t`is`;
    case ViewFilterOperand.IS_NOT:
      return t`is not`;
    case ViewFilterOperand.CONTAINS:
      return t`contains`;
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return t`doesn't contain`;
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
      return '≥';
    case ViewFilterOperand.LESS_THAN_OR_EQUAL:
      return '≤';
    case ViewFilterOperand.IS_BEFORE:
      return t`is before`;
    case ViewFilterOperand.IS_AFTER:
      return t`is after or equal`;
    case ViewFilterOperand.IS_BETWEEN:
      return t`is between`;
    case ViewFilterOperand.IS_NOT_NULL:
      return t`is not null`;
    case ViewFilterOperand.IS_EMPTY:
      return t`is empty`;
    case ViewFilterOperand.IS_NOT_EMPTY:
      return t`is not empty`;
    case ViewFilterOperand.IS_IN_PAST:
      return t`is in past`;
    case ViewFilterOperand.IS_IN_FUTURE:
      return t`is in future`;
    case ViewFilterOperand.IS_TODAY:
      return t`is today${timeZoneAbbreviationSuffix}`;
    default:
      return '';
  }
};
