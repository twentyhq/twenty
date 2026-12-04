import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';

import { type ApplicationLifecycleOperation } from 'src/engine/core-modules/application/application-install/utils/build-application-lifecycle-job-id.util';
import { JobStatusDTO } from 'src/engine/core-modules/message-queue/dtos/job-status.dto';

export enum ApplicationLifecycleOperationEnum {
  INSTALL = 'INSTALL',
  UNINSTALL = 'UNINSTALL',
  UPGRADE = 'UPGRADE',
}

registerEnumType(ApplicationLifecycleOperationEnum, {
  name: 'ApplicationLifecycleOperation',
});

export const APPLICATION_LIFECYCLE_OPERATION_TO_ENUM: Record<
  ApplicationLifecycleOperation,
  ApplicationLifecycleOperationEnum
> = {
  install: ApplicationLifecycleOperationEnum.INSTALL,
  uninstall: ApplicationLifecycleOperationEnum.UNINSTALL,
  upgrade: ApplicationLifecycleOperationEnum.UPGRADE,
};

@ObjectType('ApplicationLifecycleJob')
export class ApplicationLifecycleJobDTO {
  @Field()
  universalIdentifier: string;

  @Field(() => ApplicationLifecycleOperationEnum)
  operation: ApplicationLifecycleOperationEnum;

  @Field(() => JobStatusDTO)
  jobStatus: JobStatusDTO;
}
