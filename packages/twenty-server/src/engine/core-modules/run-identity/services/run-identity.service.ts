import { Injectable } from '@nestjs/common';

import { ApiKeyException } from 'src/engine/core-modules/api-key/exceptions/api-key.exception';
import { ApiKeyService } from 'src/engine/core-modules/api-key/services/api-key.service';
import { fromApiKeyEntityToFlat } from 'src/engine/core-modules/api-key/utils/from-api-key-entity-to-flat.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';
import {
  type ApiKeyWorkspaceAuthContext,
  type ApplicationWorkspaceAuthContext,
  type UserWorkspaceAuthContext,
} from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildApiKeyAuthContext } from 'src/engine/core-modules/auth/utils/build-api-key-auth-context.util';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import {
  type RunAuthority,
  type RunIdentity,
} from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';

type RunAuthContext =
  | UserWorkspaceAuthContext
  | ApiKeyWorkspaceAuthContext
  | ApplicationWorkspaceAuthContext;

@Injectable()
export class RunIdentityService {
  constructor(
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
    private readonly apiKeyService: ApiKeyService,
  ) {}

  // Null once the member or API key the run acts as is gone
  async findAuthContext({
    workspace,
    identity,
    application,
    actingWorkflow,
  }: {
    workspace: FlatWorkspace;
    identity: RunIdentity;
    application: FlatApplication;
    actingWorkflow?: ActingWorkflow;
  }): Promise<RunAuthContext | null> {
    const { authority } = identity;
    // Tokens issued during the run name only a member and an application, so its own role follows as a limit
    const ownRoleLimits: AccessLimit[] =
      authority.type === 'apiKey' || authority.type === 'workflow'
        ? [authority]
        : [];

    try {
      return {
        ...(await this.buildAuthorityAuthContextOrThrow({
          workspace,
          authority,
          application,
          actingWorkflow,
        })),
        limits: [...identity.limits, ...ownRoleLimits],
      };
    } catch (error) {
      if (
        error instanceof ApiKeyException ||
        (error instanceof AuthException &&
          error.code === AuthExceptionCode.UNAUTHENTICATED)
      ) {
        return null;
      }

      throw error;
    }
  }

  private async buildAuthorityAuthContextOrThrow({
    workspace,
    authority,
    application,
    actingWorkflow,
  }: {
    workspace: FlatWorkspace;
    authority: RunAuthority;
    application: FlatApplication;
    actingWorkflow?: ActingWorkflow;
  }): Promise<RunAuthContext> {
    switch (authority.type) {
      case 'workspaceMember':
        return {
          ...(await this.userWorkspaceAuthContextService.resolveWorkspaceMember(
            {
              workspaceId: workspace.id,
              workspaceMemberId: authority.workspaceMemberId,
              applicationId: null,
            },
          )),
          userSessionVariant: 'standard',
          application,
        };
      case 'apiKey':
        return {
          ...buildApiKeyAuthContext({
            workspace,
            apiKey: fromApiKeyEntityToFlat(
              await this.apiKeyService.validateApiKey(
                authority.apiKeyId,
                workspace.id,
              ),
            ),
          }),
          application,
        };
      case 'workflow':
        return {
          ...buildApplicationAuthContext({
            workspace,
            application,
            actingWorkflow,
          }),
          workflowId: authority.workflowId,
        };
      case 'application':
        return buildApplicationAuthContext({
          workspace,
          application,
          actingWorkflow,
        });
    }
  }
}
