import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { INBOX_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/internal/inbox-thread-access/constants/inbox-thread-child-object-universal-identifiers.constant';

export const INBOX_OBJECT_UNIVERSAL_IDENTIFIERS: string[] = [
  STANDARD_OBJECTS.inboxThread.universalIdentifier,
  STANDARD_OBJECTS.inboxThreadParticipant.universalIdentifier,
  ...INBOX_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
];
