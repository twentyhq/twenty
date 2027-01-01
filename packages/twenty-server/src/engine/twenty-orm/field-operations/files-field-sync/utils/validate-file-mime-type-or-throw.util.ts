import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  TwentyOrmException,
  TwentyOrmExceptionCode,
} from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';

export const validateFileMimeTypeOrThrow = ({
  fileId,
  mimeType,
  allowedMimeTypes,
}: {
  fileId: string;
  mimeType: string;
  allowedMimeTypes: readonly string[] | undefined;
}): void => {
  if (!isDefined(allowedMimeTypes) || allowedMimeTypes.includes(mimeType)) {
    return;
  }

  throw new TwentyOrmException(
    `File ${fileId} of type ${mimeType} is not accepted by this field. Accepted types: ${allowedMimeTypes.join(', ')}`,
    TwentyOrmExceptionCode.INVALID_INPUT,
    {
      userFriendlyMessage: msg`This field does not accept this type of file.`,
    },
  );
};
