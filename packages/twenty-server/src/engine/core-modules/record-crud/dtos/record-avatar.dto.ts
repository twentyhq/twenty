import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('RecordAvatar')
export class RecordAvatarDTO {
  @Field(() => String, { nullable: true })
  url: string | null;

  @Field(() => String, { nullable: true })
  iconName: string | null;

  @Field(() => String, { nullable: true })
  iconColor: string | null;

  @Field(() => String, { nullable: true })
  emoji: string | null;

  @Field(() => String, { nullable: true })
  backgroundColor: string | null;
}
