import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { assertUnreachable, CustomError, isDefined } from 'twenty-shared/utils';

import { type FlatEntityMapsExceptionContext } from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { formatWorkspaceMigrationRunnerExecutionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/format-workspace-migration-runner-execution-errors.util';

export const WorkspaceMigrationRunnerExceptionCode = {
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  EXECUTION_FAILED: 'EXECUTION_FAILED',
  APPLICATION_NOT_FOUND: 'APPLICATION_NOT_FOUND',
  DDL_LOCKED: 'DDL_LOCKED',
  DEFERRED_WORKSPACE_MIGRATION_ACTIONS_IN_PROGRESS:
    'DEFERRED_WORKSPACE_MIGRATION_ACTIONS_IN_PROGRESS',
} as const;

const getWorkspaceMigrationRunnerExceptionUserFriendlyMessage = (
  code: keyof typeof WorkspaceMigrationRunnerExceptionCode,
) => {
  switch (code) {
    case WorkspaceMigrationRunnerExceptionCode.INTERNAL_SERVER_ERROR:
      return msg`An unexpected error occurred.`;
    case WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED:
      return msg`Migration execution failed.`;
    case WorkspaceMigrationRunnerExceptionCode.APPLICATION_NOT_FOUND:
      return msg`Application not found.`;
    case WorkspaceMigrationRunnerExceptionCode.DDL_LOCKED:
      return msg`Workspace schema changes are temporarily locked.`;
    case WorkspaceMigrationRunnerExceptionCode.DEFERRED_WORKSPACE_MIGRATION_ACTIONS_IN_PROGRESS:
      return msg`A previous data model change is still being applied in the background. Please try again in a moment.`;
    default:
      assertUnreachable(code);
  }
};

export type WorkspaceMigrationRunnerExecutionErrors = {
  metadata?: Error;
  workspaceSchema?: Error;
  actionTranspilation?: Error;
};

const getActionIdentifierClauseOrThrow = ({
  action,
  failedEntityUniversalIdentifier,
}: {
  action: AllUniversalWorkspaceMigrationAction;
  failedEntityUniversalIdentifier?: string;
}): string => {
  if (action.type !== 'create') {
    return ` (universalIdentifier: ${action.universalIdentifier})`;
  }

  const [universalIdentifier, ...otherUniversalIdentifiers] =
    action.flatEntities.map((flatEntity) => flatEntity.universalIdentifier);

  if (!isNonEmptyString(universalIdentifier)) {
    throw new WorkspaceMigrationRunnerException({
      message: `Missing universalIdentifier on create action for '${action.metadataName}'`,
      code: WorkspaceMigrationRunnerExceptionCode.INTERNAL_SERVER_ERROR,
    });
  }

  if (otherUniversalIdentifiers.length === 0) {
    return ` (universalIdentifier: ${universalIdentifier})`;
  }

  if (isDefined(failedEntityUniversalIdentifier)) {
    return ` (${action.flatEntities.length} entities, failed universalIdentifier: ${failedEntityUniversalIdentifier})`;
  }

  return ` (${action.flatEntities.length} entities, first universalIdentifier: ${universalIdentifier})`;
};

const {
  // oxlint-disable-next-line unused-imports/no-unused-vars
  EXECUTION_FAILED: WorkspaceMigrationRunnerExceptionExecutionFailedCode,
  // oxlint-disable-next-line unused-imports/no-unused-vars
  ...WorkspaceMigrationRunnerExceptionCodeOtherCode
} = WorkspaceMigrationRunnerExceptionCode;

type WorkspaceMigrationRunnerExceptionConstructorArgs =
  | {
      message: string;
      code: (typeof WorkspaceMigrationRunnerExceptionCodeOtherCode)[keyof typeof WorkspaceMigrationRunnerExceptionCodeOtherCode];
      userFriendlyMessage?: MessageDescriptor;
      context?: FlatEntityMapsExceptionContext;
    }
  | {
      action: AllUniversalWorkspaceMigrationAction;
      errors: WorkspaceMigrationRunnerExecutionErrors;
      failedEntityUniversalIdentifier?: string;
      code: typeof WorkspaceMigrationRunnerExceptionExecutionFailedCode;
      userFriendlyMessage?: MessageDescriptor;
    };

export class WorkspaceMigrationRunnerException extends CustomError {
  code: keyof typeof WorkspaceMigrationRunnerExceptionCode;
  userFriendlyMessage: MessageDescriptor;
  action?: AllUniversalWorkspaceMigrationAction;
  errors?: WorkspaceMigrationRunnerExecutionErrors;
  failedEntityUniversalIdentifier?: string;
  context?: FlatEntityMapsExceptionContext;

  constructor(args: WorkspaceMigrationRunnerExceptionConstructorArgs) {
    if (args.code === WorkspaceMigrationRunnerExceptionCode.EXECUTION_FAILED) {
      const identifierClause = getActionIdentifierClauseOrThrow({
        action: args.action,
        failedEntityUniversalIdentifier: args.failedEntityUniversalIdentifier,
      });
      const executionErrorsSummary =
        formatWorkspaceMigrationRunnerExecutionErrors(args.errors);
      const causeClause = executionErrorsSummary
        ? `: ${executionErrorsSummary}`
        : '';

      super(
        `Migration action '${args.action.type}' for '${args.action.metadataName}'${identifierClause} failed${causeClause}`,
      );

      this.code = args.code;
      this.action = args.action;
      this.failedEntityUniversalIdentifier =
        args.failedEntityUniversalIdentifier;
      this.errors = args.errors;
    } else {
      super(args.message);

      this.code = args.code;
      this.context = args.context;
    }

    this.userFriendlyMessage =
      args.userFriendlyMessage ??
      getWorkspaceMigrationRunnerExceptionUserFriendlyMessage(args.code);
  }
}
