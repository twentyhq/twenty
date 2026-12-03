import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { getPageLayoutFilterBindingInvalidReason } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-invalid-reason.util';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';

const BINDING_ERROR_MESSAGES = {
  LAYOUT_MISMATCH: msg`Choose a widget on this layout.`,
  UNSUPPORTED_WIDGET: msg`Choose a chart or record table.`,
  FIELD_OBJECT_MISMATCH: msg`Choose a field from the widget's object.`,
  INCOMPATIBLE_FIELD_TYPE: msg`Choose a date or date and time field.`,
};

export const validatePageLayoutFilterBindingOrThrow = (
  target: Parameters<typeof getPageLayoutFilterBindingInvalidReason>[0],
): void => {
  const invalidReason = getPageLayoutFilterBindingInvalidReason(target);

  if (isDefined(invalidReason)) {
    throw new PageLayoutFilterException({
      message: `Invalid page layout filter binding (${invalidReason})`,
      code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      userFriendlyMessage: BINDING_ERROR_MESSAGES[invalidReason],
    });
  }
};
