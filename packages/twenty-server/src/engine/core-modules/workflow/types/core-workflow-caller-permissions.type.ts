import { type CoreWorkflowDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow.dto';

export type CoreWorkflowCallerPermissions = Pick<
  CoreWorkflowDTO,
  'canUpdate' | 'canDelete' | 'canRun'
>;
