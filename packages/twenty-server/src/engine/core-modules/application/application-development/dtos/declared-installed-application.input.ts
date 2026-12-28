import { Field, InputType } from '@nestjs/graphql';

@InputType('DeclaredInstalledApplicationInput')
export class DeclaredInstalledApplicationInput {
  @Field(() => String)
  universalIdentifier: string;

  @Field(() => String, { nullable: true })
  version?: string;
}
