import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { buildCreatedByFromFullNameMetadata } from 'src/engine/core-modules/actor/utils/build-created-by-from-full-name-metadata.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type ApplicationWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { fromWorkspaceEntityToFlat } from 'src/engine/core-modules/workspace/utils/from-workspace-entity-to-flat.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AiAgentRoleService } from 'src/engine/metadata-modules/ai/ai-agent-role/ai-agent-role.service';
import { type AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

export type UserContext = {
  firstName: string;
  lastName: string;
  jobTitle: string | null;
  locale: string;
  timezone: string | null;
};

export type AgentActorContext = {
  actorMetadata: ActorMetadata;
  userId: string;
  userWorkspaceId: string;
  workspaceMemberId: string;
  userContext: UserContext;
};

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class AgentActorContextService {
  constructor(
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly aiAgentRoleService: AiAgentRoleService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  // An agent acting through its own application, as a trigger or API run does; null once the application is gone
  async buildApplicationAgentContext({
    workspaceId,
    agent,
  }: {
    workspaceId: string;
    agent: Pick<AgentEntity, 'id' | 'applicationId'>;
  }): Promise<{
    application: FlatApplication;
    authContext: ApplicationWorkspaceAuthContext;
    agentRoleId: string | undefined;
  } | null> {
    const [workspace, { flatApplicationMaps }, agentRoleId] = await Promise.all(
      [
        this.workspaceRepository.findOneOrFail({ where: { id: workspaceId } }),
        this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatApplicationMaps',
        ]),
        this.aiAgentRoleService.findAgentRoleId({
          workspaceId,
          agentId: agent.id,
        }),
      ],
    );

    const application = findActiveFlatApplicationById(
      flatApplicationMaps,
      agent.applicationId,
    );

    if (!isDefined(application)) {
      return null;
    }

    return {
      application,
      authContext: buildApplicationAuthContext({
        workspace: fromWorkspaceEntityToFlat(workspace),
        application,
      }),
      agentRoleId,
    };
  }

  async buildUserAndAgentActorContext(
    userWorkspaceId: string,
    workspaceId: string,
  ): Promise<AgentActorContext> {
    const authContext = buildSystemAuthContext(workspaceId);

    const userWorkspace =
      await this.userWorkspaceService.findById(userWorkspaceId);

    if (!userWorkspace) {
      throw new AiException(
        'User workspace not found',
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
    }

    const workspaceMember =
      await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
        const workspaceMemberRepository =
          this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
            'workspaceMember',
          );

        return workspaceMemberRepository.findOne({
          where: {
            userId: userWorkspace.userId,
          },
        });
      }, authContext);

    if (!workspaceMember) {
      throw new AiException(
        'Workspace member not found for user',
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
    }

    const actorMetadata = buildCreatedByFromFullNameMetadata({
      fullNameMetadata: workspaceMember.name,
      workspaceMemberId: workspaceMember.id,
      source: FieldActorSource.AGENT,
    });

    const userContext: UserContext = {
      firstName: workspaceMember.name?.firstName ?? '',
      lastName: workspaceMember.name?.lastName ?? '',
      jobTitle: workspaceMember.jobTitle,
      locale: userWorkspace.locale,
      timezone: workspaceMember.timeZone ?? null,
    };

    return {
      actorMetadata,
      userId: userWorkspace.userId,
      userWorkspaceId,
      workspaceMemberId: workspaceMember.id,
      userContext,
    };
  }
}
