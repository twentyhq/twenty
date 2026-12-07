/* @license Enterprise */

import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum MetadataShareExceptionCode {
  METADATA_NOT_FOUND = 'METADATA_NOT_FOUND',
  METADATA_NOT_PRIVATE = 'METADATA_NOT_PRIVATE',
  INVALID_SHARED_WITH_USER_WORKSPACE = 'INVALID_SHARED_WITH_USER_WORKSPACE',
}

const getMetadataShareExceptionUserFriendlyMessage = (
  code: MetadataShareExceptionCode,
): MessageDescriptor => {
  switch (code) {
    case MetadataShareExceptionCode.METADATA_NOT_FOUND:
      return msg`Not found.`;
    case MetadataShareExceptionCode.METADATA_NOT_PRIVATE:
      return msg`Only private items can be shared.`;
    case MetadataShareExceptionCode.INVALID_SHARED_WITH_USER_WORKSPACE:
      return msg`It can only be shared with another member of this workspace.`;
    default:
      return assertUnreachable(code);
  }
};

export class MetadataShareException extends CustomException<MetadataShareExceptionCode> {
  constructor(message: string, code: MetadataShareExceptionCode) {
    super(message, code, {
      userFriendlyMessage: getMetadataShareExceptionUserFriendlyMessage(code),
    });
  }
}
