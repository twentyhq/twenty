import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';

export const AI_CHAT_INBOX_INDEX_PATH = getAppPath(AppPath.RecordIndexPage, {
  objectNamePlural: StandardObjectNamePlural.InboxThread,
});
