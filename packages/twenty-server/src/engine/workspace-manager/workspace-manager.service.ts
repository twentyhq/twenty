import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { MEMBER_ROLE_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { Repository } from 'typeorm';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AgentChatChannelMetadataService } from 'src/engine/metadata-modules/agent-chat-channel/services/agent-chat-channel-metadata.service';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { WorkspaceActivationRoleService } from 'src/engine/metadata-modules/role/services/workspace-activation-role.service';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceSchemaService } from 'src/engine/workspace-datasource/workspace-schema.service';
import { TwentyStandardApplicationService } from 'src/engine/workspace-manager/twenty-standard-application/services/twenty-standard-application.service';

@Injectable()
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
  ) {}

  public async init({
    workspace,
  }: {
    workspace: WorkspaceEntity;
  }): Promise<void> {
    const workspaceId = workspace.id;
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

    await this.setupDefaultRole({
      workspaceId,
      workspaceCustomFlatApplication,
    });
  }

  public async assignAdminRoleToUser({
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

  private async setupDefaultRole({
    workspaceId,
    workspaceCustomFlatApplication,
  }: {
    workspaceId: string;
    workspaceCustomFlatApplication: FlatApplication;
  }): Promise<void> {
    const existingMemberRole = await this.roleRepository.findOne(workspaceId, {
      where: { universalIdentifier: MEMBER_ROLE_UNIVERSAL_IDENTIFIER },
    });

    const memberRole =
      existingMemberRole ??
      (await this.workspaceActivationRoleService.createMemberRoleOrThrow({
        workspaceId,
        workspaceCustomFlatApplication,
      }));

    await this.workspaceRepository.update(workspaceId, {
      defaultRoleId: memberRole.id,
    });
  }
}
