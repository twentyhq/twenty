import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';

const getTimeZoneAbbreviationSuffix = (
  timeZoneAbbreviation: string | null | undefined,
) =>
  isNonEmptyString(timeZoneAbbreviation) ? ` (${timeZoneAbbreviation})` : '';

export const getOperandLabel = (
  operand: ViewFilterOperand | null | undefined,
  timeZoneAbbreviation?: string | null | undefined,
) => {
  const timeZoneAbbreviationSuffix =
    getTimeZoneAbbreviationSuffix(timeZoneAbbreviation);

  switch (operand) {
    case ViewFilterOperand.CONTAINS:
      return t`Contains`;
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return t`Doesn't contain`;
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
      return t`Greater than or equal`;
    case ViewFilterOperand.LESS_THAN_OR_EQUAL:
      return t`Less than or equal`;
    case ViewFilterOperand.IS_BEFORE:
      return t`Is before`;
    case ViewFilterOperand.IS_AFTER:
      return t`Is after or equal`;
    case ViewFilterOperand.IS_BETWEEN:
      return t`Is between`;
    case ViewFilterOperand.IS:
      return t`Is`;
    case ViewFilterOperand.IS_NOT:
      return t`Is not`;
    case ViewFilterOperand.IS_NOT_NULL:
      return t`Is not null`;
    case ViewFilterOperand.IS_EMPTY:
      return t`Is empty`;
    case ViewFilterOperand.IS_NOT_EMPTY:
      return t`Is not empty`;
    case ViewFilterOperand.IS_RELATIVE:
      return t`Is relative`;
    case ViewFilterOperand.IS_IN_PAST:
      return t`Is in past`;
    case ViewFilterOperand.IS_IN_FUTURE:
      return t`Is in future`;
    case ViewFilterOperand.IS_TODAY:
      return t`Is today${timeZoneAbbreviationSuffix}`;
    default:
      return '';
  }
};

export const getOperandLabelShort = (
  operand: ViewFilterOperand | null | undefined,
  timeZoneAbbreviation?: string | null | undefined,
) => {
  const timeZoneAbbreviationSuffix =
    getTimeZoneAbbreviationSuffix(timeZoneAbbreviation);

  switch (operand) {
    case ViewFilterOperand.IS:
    case ViewFilterOperand.CONTAINS:
      return ': ';
    case ViewFilterOperand.IS_NOT:
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return t`: Not`;
    case ViewFilterOperand.IS_NOT_NULL:
      return t`: NotNull`;
    case ViewFilterOperand.IS_NOT_EMPTY:
      return t`: NotEmpty`;
    case ViewFilterOperand.IS_EMPTY:
      return t`: Empty`;
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
      return '\u00A0≥ ';
    case ViewFilterOperand.LESS_THAN_OR_EQUAL:
      return '\u00A0≤ ';
    case ViewFilterOperand.IS_BEFORE:
      return '\u00A0< ';
    case ViewFilterOperand.IS_AFTER:
      return '\u00A0≥ ';
    case ViewFilterOperand.IS_IN_PAST:
      return t`: Past`;
    case ViewFilterOperand.IS_IN_FUTURE:
      return t`: Future`;
    case ViewFilterOperand.IS_TODAY:
      return t`: Today${timeZoneAbbreviationSuffix}`;
    default:
      return ': ';
  }
};

export const getOperandSegmentLabel = ({
  operand,
  timeZoneAbbreviation,
}: {
  operand: ViewFilterOperand | null | undefined;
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
