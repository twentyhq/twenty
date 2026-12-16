/* @license Enterprise */

import { msg } from '@lingui/core/macro';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isInboxObject } from 'src/engine/permissions/inbox-thread-access/utils/is-inbox-object.util';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';

export const assertObjectSupportsSharingOrThrow = (
  flatObjectMetadata: Pick<FlatObjectMetadata, 'universalIdentifier'>,
): void => {
  if (!isInboxObject(flatObjectMetadata)) {
    return;
  }

  throw new RecordShareException(
    'Chats are not shared as records: add participants or move the chat to a channel',
    RecordShareExceptionCode.INVALID_SHARE_WITH,
    {
      userFriendlyMessage: msg`Add participants to the chat or move it to a channel to give access to it.`,
    },
  );
};
