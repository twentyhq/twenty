import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import { ArrayUnique, IsArray, ValidateNested } from 'class-validator';

import { InboxPreferenceInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-preference.input';

@InputType('SetInboxAttentionPreferencesInput')
export class SetInboxAttentionPreferencesInputDTO {
  @IsArray()
  @ArrayUnique((preference: InboxPreferenceInputDTO) => preference.key)
  @ValidateNested({ each: true })
  @Type(() => InboxPreferenceInputDTO)
  @Field(() => [InboxPreferenceInputDTO])
  preferences: InboxPreferenceInputDTO[];
}
