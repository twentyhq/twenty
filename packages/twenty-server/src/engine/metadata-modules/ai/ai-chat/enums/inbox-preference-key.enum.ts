import { registerEnumType } from '@nestjs/graphql';

import { INBOX_PREFERENCE_KEY } from 'twenty-shared/ai';

registerEnumType(INBOX_PREFERENCE_KEY, { name: 'InboxPreferenceKey' });

export { INBOX_PREFERENCE_KEY };
