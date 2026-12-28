import { ArgsType, Field } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { Manifest } from 'twenty-shared/application';

import { DeclaredInstalledApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/declared-installed-application.input';

@ArgsType()
export class FindInstalledApplicationChangesInput {
  @Field(() => String)
  universalIdentifier: string;

  @Field(() => [DeclaredInstalledApplicationInput])
  installedApplications: DeclaredInstalledApplicationInput[];

  @Field(() => Boolean, { nullable: true })
  inferDeletionFromMissingEntities?: boolean;

  @Field(() => GraphQLJSON, {
    nullable: true,
    description:
      'Refuses to uninstall an application that this manifest still uses.',
  })
  manifest?: Manifest;
}
