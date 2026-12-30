import { Field, Float, ObjectType } from '@nestjs/graphql';

@ObjectType('TriggerCronSettings')
export class TriggerCronSettingsDTO {
  @Field()
  pattern: string;

  @Field(() => Float, { nullable: true })
  spreadMs?: number;
}
