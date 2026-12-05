import { Injectable } from '@nestjs/common';

import { ApplicationVariableEntityService } from 'src/engine/core-modules/application/application-variable/application-variable.service';
import { UserApplicationVariableValueService } from 'src/engine/core-modules/application/application-variable/user-application-variable-value.service';

@Injectable()
export class FrontComponentApplicationVariablesService {
  constructor(
    private readonly applicationVariableService: ApplicationVariableEntityService,
    private readonly userApplicationVariableValueService: UserApplicationVariableValueService,
  ) {}

  // A user's own value overrides the workspace one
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
