import { isWorkspaceApplicationProject } from '@/app/workspace-application/is-workspace-application-project';
import { CliError } from '@/output/cli-error';
import { EXIT_CODE } from '@/output/constants/exit-code.constant';

export const assertNotWorkspaceApplicationProject = async ({
  appPath,
  operation,
}: {
  appPath: string;
  operation: 'published' | 'installed' | 'uninstalled';
}) => {
  if (!(await isWorkspaceApplicationProject(appPath))) {
    return;
  }

  throw new CliError({
    code: 'INVALID_INPUT',
    exitCode: EXIT_CODE.USAGE,
    message: `This project uses defineWorkspaceApplication, so it cannot be ${operation}: every workspace already has its own workspace application.`,
    hint: 'Run twenty app apply to update the workspace application of the target workspace.',
  });
};
