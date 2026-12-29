import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('RecordIcon')
export class RecordIconDTO {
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
