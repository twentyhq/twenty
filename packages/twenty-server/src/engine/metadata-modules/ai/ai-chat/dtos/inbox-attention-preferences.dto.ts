import { Field, ObjectType } from '@nestjs/graphql';

import { InboxPreferenceDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-preference.dto';

@ObjectType('InboxAttentionPreferences')
export class InboxAttentionPreferencesDTO {
  @Field(() => [InboxPreferenceDTO])
  member: InboxPreferenceDTO[];
}
