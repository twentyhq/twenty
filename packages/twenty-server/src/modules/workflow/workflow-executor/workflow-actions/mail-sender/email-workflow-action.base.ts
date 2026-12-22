import { isNonEmptyString } from '@sniptt/guards';
import { type EmailOperation } from 'twenty-shared/types';
import { type WorkflowRunStepLog } from 'twenty-shared/workflow';

import {
  canConnectedAccountPerformEmailOperation,
  type EmailDocument,
  EMPTY_EMAIL_DOCUMENT,
  isDefined,
  isValidUuid,
  parseJson,
  resolveInput as resolveWorkflowInput,
} from 'twenty-shared/utils';
import { IsNull, type Repository } from 'typeorm';

import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { type WorkflowRunInfo } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { buildWorkflowActorMetadata } from 'src/modules/workflow/workflow-executor/utils/build-workflow-actor-metadata.util';
import { getUserFromAuthContext } from 'src/modules/workflow/workflow-executor/utils/get-user-from-auth-context.util';
import { type EmailWorkflowStepTool } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/types/email-workflow-step-tool.type';
import { type WorkflowSendEmailActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/types/workflow-send-email-action-input.type';
import { buildEmailStepLog } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/utils/build-email-step-log.util';
import { resolveEmailBody } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/utils/resolve-email-body.util';
import { resolveFileReferences } from 'src/engine/core-modules/file/utils/resolve-file-references.util';
import { ToolBackedWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/tool-backed/tool-backed.workflow-action';
import { WorkflowRunStepLogWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run-step-log.workspace-service';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export abstract class EmailWorkflowActionBase extends ToolBackedWorkflowAction<WorkflowSendEmailActionInput> {
  protected constructor(
    loggerName: string,
    workflowRunStepLogService: WorkflowRunStepLogWorkspaceService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
  ) {
    super(loggerName, workflowRunStepLogService);
  }

  protected abstract getMode(): EmailOperation;

  protected abstract override getTool(): EmailWorkflowStepTool;

  // The sender is the account picked in the step, so the run is not held to the acting member's own mailboxes
  protected override executeTool(
    toolInput: ToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    return this.getTool().executeWorkflowStep(toolInput, context);
  }

  protected override async preprocessInput(
    rawInput: WorkflowSendEmailActionInput,
    context: Record<string, unknown>,
  ): Promise<WorkflowSendEmailActionInput> {
    return {
      ...rawInput,
      files: resolveFileReferences(rawInput.files, context),
    };
  }

  protected override async toToolInput(
    resolvedInput: WorkflowSendEmailActionInput,
  ): Promise<ToolInput> {
    return {
      ...resolvedInput,
      body: parseJson<EmailDocument>(resolvedInput.body),
    };
  }

  // The body is resolved inside its document so variables are escaped per string context
  protected override resolveInput(
    input: WorkflowSendEmailActionInput,
    context: Record<string, unknown>,
  ): WorkflowSendEmailActionInput {
    const { body, ...inputWithoutBody } = input;

    return {
      ...(resolveWorkflowInput(
        inputWithoutBody,
        context,
      ) as typeof inputWithoutBody),
      // Blank bodies stay valid until the 2-59 backfill reaches them, and in runs that snapshot their steps
      body: JSON.stringify(
        isNonEmptyString(body?.trim())
          ? resolveEmailBody({ body: body, context: context })
          : EMPTY_EMAIL_DOCUMENT,
      ),
    };
  }

  protected override async buildToolExecutionContext(
    runInfo: WorkflowRunInfo,
  ): Promise<ToolExecutionContext> {
    const executionContext =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    return {
      workspaceId: runInfo.workspaceId,
      actorMetadata: buildWorkflowActorMetadata(executionContext),
      ...getUserFromAuthContext(executionContext.authContext),
    };
  }

  protected override async postprocessInput(
    resolvedInput: WorkflowSendEmailActionInput,
    workspaceId: string,
  ): Promise<WorkflowSendEmailActionInput> {
    if (!isDefined(resolvedInput.connectedAccountId)) {
      return resolvedInput;
    }

    const connectedAccountId = await this.resolveSenderConnectedAccountId(
      resolvedInput.connectedAccountId,
      workspaceId,
    );

    return { ...resolvedInput, connectedAccountId };
  }

  // The sender is a connected account id or, from a workflow variable, a workspace member id; a member id resolves
  // to that member's first connected account, anything else is returned unchanged
  protected async resolveSenderConnectedAccountId(
    senderId: string,
    workspaceId: string,
  ): Promise<string> {
    if (!isValidUuid(senderId)) {
      return senderId;
    }

    const authContext = buildSystemAuthContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMember = await this.findWorkspaceMemberById(senderId);

      if (!isDefined(workspaceMember)) {
        return senderId;
      }

      const connectedAccountId =
        await this.findFirstConnectedAccountIdByWorkspaceMember(
          workspaceMember,
          workspaceId,
        );

      if (!isDefined(connectedAccountId)) {
        throw new WorkflowStepExecutorException(
          `Workspace member '${senderId}' has no connected account that can ${this.getMode().toLowerCase()} email`,
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
      }

      return connectedAccountId;
    }, authContext);
  }

  private async findWorkspaceMemberById(
    workspaceMemberId: string,
  ): Promise<WorkspaceMemberWorkspaceEntity | null> {
    const workspaceMemberRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
        'workspaceMember',
      );

    return workspaceMemberRepository.findOne({
      where: { id: workspaceMemberId },
    });
  }

  private async findFirstConnectedAccountIdByWorkspaceMember(
    workspaceMember: WorkspaceMemberWorkspaceEntity,
    workspaceId: string,
  ): Promise<string | null> {
    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: { userId: workspaceMember.userId, workspaceId },
    });

    if (!isDefined(userWorkspace)) {
      return null;
    }

    const connectedAccounts = await this.connectedAccountRepository.find({
      where: {
        userWorkspaceId: userWorkspace.id,
        workspaceId,
        archivedAt: IsNull(),
      },
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    const operation = this.getMode();

    const emailCapableAccount = connectedAccounts.find((connectedAccount) =>
      canConnectedAccountPerformEmailOperation({ connectedAccount, operation }),
    );

    return emailCapableAccount?.id ?? null;
  }

  protected buildStepLog({
    input,
    output,
    durationMs,
  }: {
    input: WorkflowSendEmailActionInput;
    output: ToolOutput;
    durationMs: number;
  }): WorkflowRunStepLog {
    return buildEmailStepLog({
      mode: this.getMode(),
      input,
      output,
      durationMs,
    });
  }
}
