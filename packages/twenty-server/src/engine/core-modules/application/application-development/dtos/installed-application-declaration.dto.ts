import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('InstalledApplicationDeclaration')
export class InstalledApplicationDeclarationDTO {
  @Field(() => String)
  universalIdentifier: string;

  @Field(() => String, { nullable: true })
  name?: string;

  @Field(() => String, { nullable: true })
  version?: string;
}
