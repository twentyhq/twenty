import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

export const buildInvalidViewDataException = (message: string) =>
  new ViewException(message, ViewExceptionCode.INVALID_VIEW_DATA);
