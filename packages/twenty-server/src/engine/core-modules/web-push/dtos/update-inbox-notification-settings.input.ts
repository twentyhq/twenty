import { Field, InputType } from '@nestjs/graphql';

import { IsBoolean } from 'class-validator';

@InputType()
export class UpdateInboxNotificationSettingsInput {
  @Field(() => Boolean)
  @IsBoolean()
  isInboxNotificationPreviewEnabled: boolean;
}
