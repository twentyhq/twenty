import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum PageLayoutFilterExceptionCode {
  PAGE_LAYOUT_FILTER_NOT_FOUND = 'PAGE_LAYOUT_FILTER_NOT_FOUND',
  INVALID_PAGE_LAYOUT_FILTER_DATA = 'INVALID_PAGE_LAYOUT_FILTER_DATA',
}

export enum PageLayoutFilterExceptionMessageKey {
  PAGE_LAYOUT_FILTER_NOT_FOUND = 'PAGE_LAYOUT_FILTER_NOT_FOUND',
  LABEL_REQUIRED = 'LABEL_REQUIRED',
  PAGE_LAYOUT_ID_REQUIRED = 'PAGE_LAYOUT_ID_REQUIRED',
  FIELD_METADATA_ID_REQUIRED = 'FIELD_METADATA_ID_REQUIRED',
}

const getPageLayoutFilterExceptionUserFriendlyMessage = (
  code: PageLayoutFilterExceptionCode,
) => {
  switch (code) {
    case PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND:
      return msg`Page layout filter not found.`;
    case PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA:
      return msg`Invalid page layout filter data.`;
    default:
      assertUnreachable(code);
  }
};

export class PageLayoutFilterException extends CustomException<PageLayoutFilterExceptionCode> {
  constructor(
    message: string,
    code: PageLayoutFilterExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getPageLayoutFilterExceptionUserFriendlyMessage(code),
    });
  }
}

export const generatePageLayoutFilterExceptionMessage = (
  key: PageLayoutFilterExceptionMessageKey,
  value?: string,
): string => {
  switch (key) {
    case PageLayoutFilterExceptionMessageKey.PAGE_LAYOUT_FILTER_NOT_FOUND:
      return `Page layout filter with ID "${value}" not found`;
    case PageLayoutFilterExceptionMessageKey.LABEL_REQUIRED:
      return 'Page layout filter label is required';
    case PageLayoutFilterExceptionMessageKey.PAGE_LAYOUT_ID_REQUIRED:
      return 'Page layout ID is required';
    case PageLayoutFilterExceptionMessageKey.FIELD_METADATA_ID_REQUIRED:
      return 'Field metadata ID is required';
    default:
      assertUnreachable(key);
  }
};
