import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type FilterValueValidationIssue } from 'twenty-shared/utils';

import { ViewFilterExceptionCode } from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';

export const getInvalidViewFilterValueErrorFromIssue = ({
  stringifiedValue,
  operand,
  filterType,
  hint,
}: FilterValueValidationIssue) => ({
  code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
  message: isNonEmptyString(hint)
    ? t`Value "${stringifiedValue}" is not valid for operand "${operand}" on field type "${filterType}". ${hint}`
    : t`Value "${stringifiedValue}" is not valid for operand "${operand}" on field type "${filterType}".`,
  userFriendlyMessage: msg`Filter value is not valid for this operand`,
});
