import { Field, InputType } from '@nestjs/graphql';

import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import {
  type InboxAttentionLevel,
  type InboxPreferenceKey,
} from 'twenty-shared/ai';

import { INBOX_ATTENTION_LEVEL } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-attention-level.enum';
import { INBOX_PREFERENCE_KEY } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-preference-key.enum';

@InputType('InboxPreferenceInput')
export class InboxPreferenceInputDTO {
  @IsEnum(INBOX_PREFERENCE_KEY)
  @Field(() => INBOX_PREFERENCE_KEY)
  key: InboxPreferenceKey;

  @IsOptional()
  @IsEnum(INBOX_ATTENTION_LEVEL)
  @Field(() => INBOX_ATTENTION_LEVEL, { nullable: true })
  badge?: InboxAttentionLevel | null;

  @IsOptional()
  @IsBoolean()
  @Field(() => Boolean, { nullable: true })
  push?: boolean | null;
}
