import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { MEMBER_ROLE_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { Not, type QueryRunner, Repository } from 'typeorm';
import { v4 } from 'uuid';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AgentChatChannelMetadataService } from 'src/engine/metadata-modules/agent-chat-channel/services/agent-chat-channel-metadata.service';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { WorkspaceActivationRoleService } from 'src/engine/metadata-modules/role/services/workspace-activation-role.service';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceSchemaService } from 'src/engine/workspace-datasource/workspace-schema.service';
import { PreCreatedWorkspaceService } from 'src/engine/workspace-manager/pre-created-workspace/services/pre-created-workspace.service';
import { TwentyStandardApplicationService } from 'src/engine/workspace-manager/twenty-standard-application/services/twenty-standard-application.service';
import { type CreatedWorkspace } from 'src/engine/workspace-manager/types/created-workspace.type';

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class WorkspaceManagerService {
  private readonly logger = new Logger(WorkspaceManagerService.name);

  constructor(
    private readonly workspaceSchemaService: WorkspaceSchemaService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly workspaceActivationRoleService: WorkspaceActivationRoleService,
    private readonly roleAssignmentWriteService: RoleAssignmentWriteService,
    private readonly twentyStandardApplicationService: TwentyStandardApplicationService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectWorkspaceScopedRepository(RoleEntity)
    private readonly roleRepository: WorkspaceScopedRepository<RoleEntity>,
    private readonly applicationService: ApplicationService,
    private readonly agentChatChannelMetadataService: AgentChatChannelMetadataService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly preCreatedWorkspaceService: PreCreatedWorkspaceService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async createOrClaimWorkspace({
    subdomain,
    displayName,
    queryRunner,
  }: {
    subdomain: string;
    displayName: string;
    queryRunner: QueryRunner;
  }): Promise<CreatedWorkspace> {
    const claimedWorkspace = await this.preCreatedWorkspaceService.claim({
      subdomain,
      displayName,
      queryRunner,
    });

    if (isDefined(claimedWorkspace)) {
      return claimedWorkspace;
    }

    return this.insertWorkspace({
      subdomain,
      displayName,
      activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
      queryRunner,
    });
  }

  // Only after the sign-up commit: before it, a concurrent read could re-cache the
  // pre-created row and the refill would still count the claimed workspace
  async refreshCachesAndRefillPreCreatedWorkspaces(
    workspaceId: string,
  ): Promise<void> {
    await this.coreEntityCacheService.invalidate(
      'workspaceEntity',
      workspaceId,
    );
    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatApplicationMaps',
    ]);
    await this.preCreatedWorkspaceService.enqueueRefill();
  }

  async countWorkspacesExcludingPreCreated(): Promise<number> {
    return this.workspaceRepository.count({
      where: { activationStatus: Not(WorkspaceActivationStatus.PRE_CREATED) },
    });
  }

  async insertWorkspace({
    subdomain,
    displayName,
    activationStatus,
    queryRunner,
  }: {
    subdomain: string;
    displayName?: string;
    activationStatus: WorkspaceActivationStatus;
    queryRunner: QueryRunner;
  }): Promise<CreatedWorkspace> {
    const workspaceCustomApplicationId = v4();

    const workspace = await queryRunner.manager.save(
      WorkspaceEntity,
      queryRunner.manager.create(WorkspaceEntity, {
        id: v4(),
        subdomain,
        displayName,
        workspaceCustomApplicationId,
        inviteHash: v4(),
        activationStatus,
      }),
    );

    const customApplication =
      await this.applicationService.createWorkspaceCustomApplication(
        {
          workspaceId: workspace.id,
          applicationId: workspaceCustomApplicationId,
        },
        queryRunner,
      );

    return {
      workspace,
      customApplicationUniversalIdentifier:
        customApplication.universalIdentifier,
    };
  }

  public async build({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<{ memberRoleId: string }> {
    const schemaCreationStart = performance.now();
    const schemaName =
      await this.workspaceSchemaService.createWorkspaceDBSchema(workspaceId);

    const schemaCreationEnd = performance.now();

    this.logger.log(
      `Schema creation took ${schemaCreationEnd - schemaCreationStart}ms`,
    );

    const dataSourceMetadataCreationStart = performance.now();

    await this.workspaceRepository.update(workspaceId, {
      databaseSchema: schemaName,
    });

    await this.applicationService.createTwentyStandardApplication({
      workspaceId,
    });

    await this.twentyStandardApplicationService.synchronizeTwentyStandardApplicationOrThrow(
      {
        workspaceId,
        shouldDeferActions: true,
      },
    );

    await this.agentChatChannelMetadataService.ensureChannelViewsExist(
      workspaceId,
    );

    const dataSourceMetadataCreationEnd = performance.now();

    this.logger.log(
      `Metadata creation took ${dataSourceMetadataCreationEnd - dataSourceMetadataCreationStart}ms`,
    );

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    await this.workspaceActivationRoleService.findOrCreateCustomApplicationGrantedRoleOrThrow(
      {
        workspaceId,
        workspaceCustomFlatApplication,
      },
    );

    await this.workspaceActivationRoleService.findOrCreateAdminRoleOrThrow({
      workspaceId,
      workspaceCustomFlatApplication,
    });

    const existingMemberRole = await this.roleRepository.findOne(workspaceId, {
      where: { universalIdentifier: MEMBER_ROLE_UNIVERSAL_IDENTIFIER },
    });

    const memberRole =
      existingMemberRole ??
      (await this.workspaceActivationRoleService.createMemberRoleOrThrow({
        workspaceId,
        workspaceCustomFlatApplication,
      }));

    return { memberRoleId: memberRole.id };
  }

  public async assignAdminRole({
    workspaceId,
    userId,
  }: {
    workspaceId: string;
    userId: string;
  }): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const adminRoleId =
      await this.workspaceActivationRoleService.findOrCreateAdminRoleOrThrow({
        workspaceId,
        workspaceCustomFlatApplication,
      });

    const userWorkspace = await this.userWorkspaceRepository.findOneOrFail({
      where: { workspaceId, userId },
    });

    await this.roleAssignmentWriteService.assignRoleToUserWorkspaces({
      workspaceId,
      userWorkspaceIds: [userWorkspace.id],
      roleId: adminRoleId,
    });
  }
}
