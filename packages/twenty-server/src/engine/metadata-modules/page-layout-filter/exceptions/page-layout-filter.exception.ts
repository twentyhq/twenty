import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum PageLayoutFilterExceptionCode {
  PAGE_LAYOUT_FILTER_NOT_FOUND = 'PAGE_LAYOUT_FILTER_NOT_FOUND',
  INVALID_PAGE_LAYOUT_FILTER_DATA = 'INVALID_PAGE_LAYOUT_FILTER_DATA',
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
  constructor({
    message,
    code,
    userFriendlyMessage,
  }: {
    message: string;
    code: PageLayoutFilterExceptionCode;
    userFriendlyMessage?: MessageDescriptor;
  }) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getPageLayoutFilterExceptionUserFriendlyMessage(code),
    });
  }
}
