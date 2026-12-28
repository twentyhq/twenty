import { Field, ObjectType } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { type SyncAction } from 'twenty-shared/metadata';

import { InstalledApplicationChangeDTO } from 'src/engine/core-modules/application/application-development/dtos/installed-application-change.dto';
import { ApplicationApplyStep } from 'src/engine/core-modules/application/application-development/enums/application-apply-step.enum';
import { JobStatusDTO } from 'src/engine/core-modules/message-queue/dtos/job-status.dto';

@ObjectType('ApplyApplicationJobStatus')
export class ApplyApplicationJobStatusDTO extends JobStatusDTO {
  @Field(() => ApplicationApplyStep, { nullable: true })
  step?: ApplicationApplyStep;

  @Field(() => InstalledApplicationChangeDTO, { nullable: true })
  currentApplicationChange?: InstalledApplicationChangeDTO;

  @Field(() => [InstalledApplicationChangeDTO])
  appliedApplicationChanges: InstalledApplicationChangeDTO[];

  @Field(() => GraphQLJSON, {
    nullable: true,
    description: 'Null until the metadata of the application is synced.',
  })
  appliedActions?: SyncAction[];

  @Field(() => [InstalledApplicationChangeDTO], {
    description:
      'Uninstalls the job stopped at because the request did not approve them.',
  })
  unapprovedUninstalls: InstalledApplicationChangeDTO[];

  @Field(() => GraphQLJSON, {
    description:
      'Object and field deletions the job stopped at because the request did not approve them.',
  })
  unapprovedActions: SyncAction[];
}
