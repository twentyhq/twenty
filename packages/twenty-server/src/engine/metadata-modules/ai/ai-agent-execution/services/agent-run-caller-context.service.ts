import { Injectable } from '@nestjs/common';

import { FieldActorSource } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { buildCreatedByFromFullNameMetadata } from 'src/engine/core-modules/actor/utils/build-created-by-from-full-name-metadata.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { type AgentRunExecutionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-execution-context.type';
import { buildAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-auth-context.util';
import { buildAgentRunTurnCreatedBy } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-turn-created-by.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';

@Injectable()
export class AgentRunCallerContextService {
  constructor(
    private readonly runIdentityService: RunIdentityService,
    private readonly rolePermissionsService: RolePermissionsService,
  ) {}

  async buildExecutionContext({
    workspace,
    identity,
    requestUserWorkspaceId,
    agentId,
    application,
    callerApplication,
  }: {
    workspace: FlatWorkspace;
    agentId?: string;
    identity: RunIdentity;
    requestUserWorkspaceId: string | null;
    application: FlatApplication;
    // differs from application when an application runs an agent of another one
    callerApplication: FlatApplication | undefined;
  }): Promise<AgentRunExecutionContext> {
    const callerAuthContext = await this.findCallerAuthContext({
      workspace,
      identity,
      application,
    });

    if (!isDefined(callerAuthContext)) {
      throw identity.authority.type === 'workspaceMember'
        ? new AiException(
            `Workspace member ${identity.authority.workspaceMemberId} not found or without a role`,
            AiExceptionCode.RUN_AS_WORKSPACE_MEMBER_NOT_FOUND,
          )
        : new AiException(
            'The API key this run acts as can no longer be used',
            AiExceptionCode.AGENT_EXECUTION_FAILED,
          );
    }

    const actorMetadata = isUserAuthContext(callerAuthContext)
      ? buildCreatedByFromFullNameMetadata({
          fullNameMetadata: callerAuthContext.workspaceMember.name,
          workspaceMemberId: callerAuthContext.workspaceMemberId,
          source: FieldActorSource.AGENT,
        })
      : undefined;
    const authContext = buildAgentRunAuthContext({
      authContext: callerAuthContext,
      agentId,
      application,
    });

    return {
      authContext,
      actorMetadata,
      turnCreatedBy: buildAgentRunTurnCreatedBy({
        actorMetadata,
        callerApplication,
        authContext,
      }),
      userWorkspaceId: isUserAuthContext(authContext)
        ? authContext.userWorkspaceId
        : requestUserWorkspaceId,
      conversationViewer: {
        workspaceMemberId: isUserAuthContext(authContext)
          ? authContext.workspaceMemberId
          : undefined,
        applicationId: callerApplication?.id,
      },
    };
  }

  // Null once the caller is gone, or is a member left without a role
  async findCallerAuthContext({
    workspace,
    identity,
    application,
  }: {
    workspace: FlatWorkspace;
    identity: RunIdentity;
    application: FlatApplication;
  }): Promise<WorkspaceAuthContext | null> {
    const authContext = await this.runIdentityService.findAuthContext({
      workspace,
      identity,
      application,
    });

    if (authContext?.type !== 'user') {
      return authContext;
    }

    const memberRoleIds = await this.rolePermissionsService.findRoleIds({
      authContext: {
        type: 'user',
        workspace,
        workspaceMemberId: authContext.workspaceMemberId,
      },
    });

    return isNonEmptyArray(memberRoleIds) ? authContext : null;
  }
}
