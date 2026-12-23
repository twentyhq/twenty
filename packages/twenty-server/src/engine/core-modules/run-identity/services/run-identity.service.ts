import { Injectable } from '@nestjs/common';

import { ApiKeyException } from 'src/engine/core-modules/api-key/exceptions/api-key.exception';
import { ApiKeyService } from 'src/engine/core-modules/api-key/services/api-key.service';
import { fromApiKeyEntityToFlat } from 'src/engine/core-modules/api-key/utils/from-api-key-entity-to-flat.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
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
  type RunLimit,
} from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type InheritedLimit } from 'src/engine/permissions/principal/types/inherited-limit.type';
import { resolveRuntimeLimitingRole } from 'src/engine/permissions/role/utils/resolve-runtime-limiting-role.util';

type RunAuthContext =
  | UserWorkspaceAuthContext
  | ApiKeyWorkspaceAuthContext
  | ApplicationWorkspaceAuthContext;

@Injectable()
export class RunIdentityService {
  constructor(
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
    private readonly apiKeyService: ApiKeyService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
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
    try {
      return {
        ...(await this.buildAuthorityAuthContextOrThrow({
          workspace,
          authority: identity.authority,
          application,
          actingWorkflow,
        })),
        inheritedLimits: await this.resolveInheritedLimits({
          workspaceId: workspace.id,
          limits: identity.limits,
        }),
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

  private async resolveInheritedLimits({
    workspaceId,
    limits,
  }: {
    workspaceId: string;
    limits: RunLimit[];
  }): Promise<InheritedLimit[]> {
    if (!limits.some(({ type }) => type === 'scope')) {
      return limits.filter((limit) => limit.type !== 'scope');
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        },
      );

    return limits.map((limit) => {
      if (limit.type !== 'scope') {
        return limit;
      }

      return {
        type: 'scope',
        runtimeLimitingRole: resolveRuntimeLimitingRole({
          scope: limit.scope,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
        }),
      };
    });
  }
}
