import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('RecordAvatarGlyph')
export class RecordAvatarGlyphDTO {
  @Field(() => String, { nullable: true })
  iconName: string | null;

  @Field(() => String, { nullable: true })
  iconColor: string | null;

  @Field(() => String, { nullable: true })
  emoji: string | null;

  @Field(() => String, { nullable: true })
  backgroundColor: string | null;
}
