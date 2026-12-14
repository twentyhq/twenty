import { Field, ObjectType } from '@nestjs/graphql';

import {
  type InboxAttentionLevel,
  type InboxPreferenceKey,
} from 'twenty-shared/ai';

import { INBOX_ATTENTION_LEVEL } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-attention-level.enum';
import { INBOX_PREFERENCE_KEY } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-preference-key.enum';

@ObjectType('InboxPreference')
export class InboxPreferenceDTO {
  @Field(() => INBOX_PREFERENCE_KEY)
  key: InboxPreferenceKey;

  @Field(() => INBOX_ATTENTION_LEVEL, { nullable: true })
  badge: InboxAttentionLevel | null;

  @Field(() => Boolean, { nullable: true })
  push: boolean | null;
}
