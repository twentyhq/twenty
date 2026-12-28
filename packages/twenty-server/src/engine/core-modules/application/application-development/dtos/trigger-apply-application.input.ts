import { ArgsType, Field } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { Manifest } from 'twenty-shared/application';

import { DeclaredInstalledApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/declared-installed-application.input';

@ArgsType()
export class TriggerApplyApplicationInput {
  @Field(() => GraphQLJSON)
  manifest: Manifest;

  @Field(() => [DeclaredInstalledApplicationInput], {
    nullable: true,
    description:
      'Without it the installed applications are left alone, even when deletions are inferred.',
  })
  installedApplications?: DeclaredInstalledApplicationInput[];

  @Field(() => Boolean, { nullable: true })
  inferDeletionFromMissingEntities?: boolean;

  @Field(() => [String], {
    description:
      'Universal identifiers of the applications to uninstall and of the objects and fields to delete. The job stops before any other deletion.',
  })
  approvedDeletionUniversalIdentifiers: string[];
}
