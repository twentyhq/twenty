import { Injectable } from '@nestjs/common';

import { FRONT_COMPONENT_BATCH_SIZE } from 'twenty-shared/application';
import { memoizeLeastRecentlyUsed } from 'twenty-shared/utils';

import { ApplicationVariableEntityService } from 'src/engine/core-modules/application/application-variable/application-variable.service';
import { UserApplicationVariableValueService } from 'src/engine/core-modules/application/application-variable/user-application-variable-value.service';

@Injectable()
export class FrontComponentApplicationVariablesService {
  constructor(
    private readonly applicationVariableService: ApplicationVariableEntityService,
    private readonly userApplicationVariableValueService: UserApplicationVariableValueService,
  ) {}

  createPublicVariablesLoader(workspaceId: string, userWorkspaceId: string) {
    return memoizeLeastRecentlyUsed({
      maxEntries: FRONT_COMPONENT_BATCH_SIZE,
      compute: (applicationId) =>
        this.getPublicApplicationVariables({
          workspaceId,
          userWorkspaceId,
          applicationId,
        }),
    });
  }

  async getPublicApplicationVariables({
    workspaceId,
    applicationId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    applicationId: string;
    userWorkspaceId: string;
  }): Promise<Record<string, string>> {
    const [workspaceVariables, userVariables] = await Promise.all([
      this.applicationVariableService.getPublicEnvVariables({
        workspaceId,
        applicationId,
      }),
      this.userApplicationVariableValueService.getPublicEnvVariables({
        workspaceId,
        applicationId,
        userWorkspaceId,
      }),
    ]);

    return { ...workspaceVariables, ...userVariables };
  }
}
