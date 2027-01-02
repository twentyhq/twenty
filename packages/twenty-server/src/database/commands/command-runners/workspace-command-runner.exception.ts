import { msg } from '@lingui/core/macro';

import { CustomException } from 'src/utils/custom-exception';

export type WorkspaceCommandRunnerExceptionCode = 'INVALID_WORKSPACE_ID';

export class WorkspaceCommandRunnerException extends CustomException<WorkspaceCommandRunnerExceptionCode> {
  constructor({
    message,
    code,
  }: {
    message: string;
    code: WorkspaceCommandRunnerExceptionCode;
  }) {
    super(message, code, {
      userFriendlyMessage: msg`Unable to run the command on these workspaces.`,
    });
  }
}
