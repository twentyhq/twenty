import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import {
  Args,
  Context,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';

import { msg } from '@lingui/core/macro';
import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { RoleManifestScalarType } from 'src/engine/core-modules/application/application-manifest/scalars/role-manifest.scalar';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { WorkspaceMemberDTO } from 'src/engine/core-modules/user/dtos/workspace-member.dto';
import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { AiAgentRoleService } from 'src/engine/metadata-modules/ai/ai-agent-role/ai-agent-role.service';
import { AgentDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent.dto';
import { FieldPermissionDTO } from 'src/engine/metadata-modules/object-permission/dtos/field-permission.dto';
import { ObjectPermissionDTO } from 'src/engine/metadata-modules/object-permission/dtos/object-permission.dto';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { UpsertFieldPermissionsInput } from 'src/engine/metadata-modules/object-permission/dtos/upsert-field-permissions.input';
import { UpsertObjectPermissionsInput } from 'src/engine/metadata-modules/object-permission/dtos/upsert-object-permissions.input';
import { FieldPermissionService } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.service';
import { ObjectPermissionService } from 'src/engine/metadata-modules/object-permission/object-permission.service';
import { fromFlatFieldPermissionToFieldPermissionDto } from 'src/engine/metadata-modules/object-permission/utils/from-flat-field-permission-to-field-permission-dto.util';
import { fromFlatObjectPermissionToObjectPermissionDto } from 'src/engine/metadata-modules/object-permission/utils/from-flat-object-permission-to-object-permission-dto.util';
import { RoleApplicationDTO } from 'src/engine/metadata-modules/role-application/dtos/role-application.dto';
import { RoleApplicationService } from 'src/engine/metadata-modules/role-application/role-application.service';
import { fromFlatRoleApplicationToRoleApplicationDto } from 'src/engine/metadata-modules/role-application/utils/from-flat-role-application-to-role-application-dto.util';
import { RolePermissionFlagDTO } from 'src/engine/metadata-modules/role-permission-flag/dtos/role-permission-flag.dto';
import { UpsertPermissionFlagsInput } from 'src/engine/metadata-modules/role-permission-flag/dtos/upsert-permission-flags.input';
import { RolePermissionFlagService } from 'src/engine/metadata-modules/role-permission-flag/role-permission-flag.service';
import { fromFlatRolePermissionFlagToRolePermissionFlagDto } from 'src/engine/metadata-modules/role-permission-flag/utils/from-flat-role-permission-flag-to-role-permission-flag-dto.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { ROLE_ASSIGNMENT_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-assignment-access-policy.constant';
import { ROLE_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-read-access-policy.constant';
import { ROLE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-write-access-policy.constant';
import { CreateRoleInput } from 'src/engine/metadata-modules/role/dtos/create-role.input';
import {
  ApiKeyForRoleDTO,
  RoleDTO,
} from 'src/engine/metadata-modules/role/dtos/role.dto';
import { UpdateRoleInput } from 'src/engine/metadata-modules/role/dtos/update-role.input';
import { LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON } from 'src/engine/metadata-modules/role/constants/legacy-inbox-channel-access-deprecation-reason.constant';
import { RoleService } from 'src/engine/metadata-modules/role/role.service';
import { ApplicationGrantRoleEditService } from 'src/engine/metadata-modules/role/services/application-grant-role-edit.service';
import { UpsertRowLevelPermissionRulesInput } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/inputs/upsert-row-level-permission-rules.input';
import { RowLevelPermissionPredicateGroupDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-predicate-group.dto';
import { RowLevelPermissionRuleDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-rule.dto';
import { RowLevelPermissionPredicateDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-predicate.dto';
import { UpsertRowLevelPermissionRulesResultDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/upsert-row-level-permission-rules-result.dto';
import { RowLevelPermissionPredicateGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/row-level-permission-predicate/filters/row-level-permission-predicate-graphql-api-exception.filter';
import { RowLevelPermissionPredicateService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate.service';
import { AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import { AccessGroupPropagationProgressDTO } from 'src/engine/permissions/dtos/access-group-propagation-progress.dto';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@MetadataResolver(() => RoleDTO)
@UsePipes(ResolverValidationPipe)
@UseFilters(
  RowLevelPermissionPredicateGraphqlApiExceptionFilter,
  PermissionsGraphqlApiExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
  AuthGraphqlApiExceptionFilter,
)
@UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
export class RoleResolver {
  constructor(
    private readonly roleAssignmentWriteService: RoleAssignmentWriteService,
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly roleService: RoleService,
    private readonly objectPermissionService: ObjectPermissionService,
    private readonly rolePermissionFlagService: RolePermissionFlagService,
    private readonly roleApplicationService: RoleApplicationService,
    private readonly agentRoleService: AiAgentRoleService,
    private readonly fieldPermissionService: FieldPermissionService,
    private readonly applicationService: ApplicationService,
    private readonly rowLevelPermissionPredicateService: RowLevelPermissionPredicateService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly accessGroupPropagationProgressReadService: AccessGroupPropagationProgressReadService,
    private readonly applicationGrantRoleEditService: ApplicationGrantRoleEditService,
  ) {}

  @Query(() => [RoleDTO])
  @UseGuards(AccessPolicyGuard(ROLE_READ_ACCESS_POLICY))
  async getRoles(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<RoleDTO[]> {
    return this.roleService.getWorkspaceRoles(workspace.id);
  }

  @Query(() => RoleDTO)
  @UseGuards(AccessPolicyGuard(ROLE_READ_ACCESS_POLICY))
  async getRole(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('id', { type: () => UUIDScalarType }) id: string,
  ): Promise<RoleDTO> {
    const role = await this.roleService.getRoleById(id, workspace.id);

    if (!isDefined(role)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
      );
    }

    return role;
  }

  @Query(() => AccessGroupPropagationProgressDTO)
  @UseGuards(AccessPolicyGuard(ROLE_READ_ACCESS_POLICY))
  async accessGroupPropagationProgress(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<AccessGroupPropagationProgressDTO> {
    return this.accessGroupPropagationProgressReadService.findProgress(
      workspace.id,
    );
  }

  @Mutation(() => WorkspaceMemberDTO)
  @UseGuards(AccessPolicyGuard(ROLE_ASSIGNMENT_ACCESS_POLICY))
  async updateWorkspaceMemberRole(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('workspaceMemberId', { type: () => UUIDScalarType })
    workspaceMemberId: string,
    @Args('roleId', { type: () => UUIDScalarType }) roleId: string,
    @AuthUserWorkspaceId()
    actingUserWorkspaceId: string,
  ): Promise<WorkspaceMemberDTO> {
    const { workspaceMember, userWorkspaceId } =
      await this.roleAssignmentWriteService.assignRoleToWorkspaceMember({
        workspaceId: workspace.id,
        workspaceMemberId,
        roleId,
        actingUserWorkspaceId,
      });

    const roles = await this.rolePermissionsService
      .findRolesByUserWorkspaceIds({
        userWorkspaceIds: [userWorkspaceId],
        workspaceId: workspace.id,
      })
      .then(
        (rolesByUserWorkspaces) =>
          rolesByUserWorkspaces?.get(userWorkspaceId) ?? [],
      );

    return {
      ...workspaceMember,
      userWorkspaceId,
      roles,
    } as WorkspaceMemberDTO;
  }

  @Mutation(() => RoleDTO)
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async createOneRole(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('createRoleInput') createRoleInput: CreateRoleInput,
  ): Promise<RoleDTO> {
    const { id: workspaceId } = workspace;
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    return await this.roleService.createRole({
      workspaceId,
      input: createRoleInput,
      ownerFlatApplication: workspaceCustomFlatApplication,
    });
  }

  @Mutation(() => RoleDTO)
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async updateOneRole(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('updateRoleInput') updateRoleInput: UpdateRoleInput,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthUserWorkspaceId({ allowUndefined: true })
    actingUserWorkspaceId?: string,
  ): Promise<RoleDTO> {
    const actingRoleIds = await this.getActingRoleIds({
      workspaceId: workspace.id,
      actingUserWorkspaceId,
    });

    const updateRole = () =>
      this.roleService.updateRole({
        input: updateRoleInput,
        workspaceId: workspace.id,
        actingRoleIds,
      });

    const grantedApplicationUniversalIdentifier =
      await this.applicationGrantRoleEditService.findGrantedApplicationUniversalIdentifier(
        {
          workspace,
          roleUniversalIdentifier:
            await this.findRoleUniversalIdentifierOrThrow({
              workspaceId: workspace.id,
              roleId: updateRoleInput.id,
            }),
        },
      );

    if (!isDefined(grantedApplicationUniversalIdentifier)) {
      return updateRole();
    }

    await this.applicationGrantRoleEditService.assertCanEditApplicationGrant(
      authContext,
    );

    return this.applicationGrantRoleEditService.withApplicationLock({
      workspaceId: workspace.id,
      applicationUniversalIdentifier: grantedApplicationUniversalIdentifier,
      edit: updateRole,
    });
  }

  @Mutation(() => RoleDTO)
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async saveRole(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('role', { type: () => RoleManifestScalarType }) role: RoleManifest,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthUserWorkspaceId({ allowUndefined: true })
    actingUserWorkspaceId?: string,
  ): Promise<RoleDTO> {
    const actingRoleIds = await this.getActingRoleIds({
      workspaceId: workspace.id,
      actingUserWorkspaceId,
    });

    const saveRole = () =>
      this.roleService.saveRole({
        roleManifest: role,
        workspaceId: workspace.id,
        actingRoleIds,
      });

    const grantedApplicationUniversalIdentifier =
      await this.applicationGrantRoleEditService.findGrantedApplicationUniversalIdentifier(
        {
          workspace,
          roleUniversalIdentifier: role.universalIdentifier,
        },
      );

    if (!isDefined(grantedApplicationUniversalIdentifier)) {
      return saveRole();
    }

    await this.applicationGrantRoleEditService.assertCanEditApplicationGrant(
      authContext,
    );

    return this.applicationGrantRoleEditService.withApplicationLock({
      workspaceId: workspace.id,
      applicationUniversalIdentifier: grantedApplicationUniversalIdentifier,
      edit: saveRole,
    });
  }

  @Mutation(() => String)
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async deleteOneRole(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('roleId', { type: () => UUIDScalarType }) roleId: string,
    @AuthUserWorkspaceId({ allowUndefined: true })
    actingUserWorkspaceId?: string,
  ): Promise<string> {
    const deletedRole = await this.roleService.deleteRole({
      roleId,
      workspaceId: workspace.id,
      actingRoleIds: await this.getActingRoleIds({
        workspaceId: workspace.id,
        actingUserWorkspaceId,
      }),
    });

    return deletedRole.id;
  }

  private async findRoleUniversalIdentifierOrThrow({
    workspaceId,
    roleId,
  }: {
    workspaceId: string;
    roleId: string;
  }): Promise<string> {
    const { flatRoleMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatRoleMaps'] },
      );

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(flatRole)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
        {
          userFriendlyMessage: msg`The role you are trying to modify could not be found.`,
        },
      );
    }

    return flatRole.universalIdentifier;
  }

  // Lockout protection only applies to human actors; API-key callers have no user workspace
  private async getActingRoleIds({
    workspaceId,
    actingUserWorkspaceId,
  }: {
    workspaceId: string;
    actingUserWorkspaceId?: string;
  }): Promise<string[] | undefined> {
    if (!isDefined(actingUserWorkspaceId)) {
      return undefined;
    }

    return this.rolePermissionsService.findUserWorkspaceRoleIdsOrThrow({
      workspaceId,
      userWorkspaceId: actingUserWorkspaceId,
    });
  }

  @Mutation(() => [ObjectPermissionDTO])
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async upsertObjectPermissions(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('upsertObjectPermissionsInput')
    upsertObjectPermissionsInput: UpsertObjectPermissionsInput,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ObjectPermissionDTO[]> {
    const upsertObjectPermissions = async () => {
      const flatObjectPermissions =
        await this.objectPermissionService.upsertObjectPermissions({
          workspaceId: workspace.id,
          input: upsertObjectPermissionsInput,
        });

      return flatObjectPermissions.map(
        fromFlatObjectPermissionToObjectPermissionDto,
      );
    };

    const grantedApplicationUniversalIdentifier =
      await this.applicationGrantRoleEditService.findGrantedApplicationUniversalIdentifier(
        {
          workspace,
          roleUniversalIdentifier:
            await this.findRoleUniversalIdentifierOrThrow({
              workspaceId: workspace.id,
              roleId: upsertObjectPermissionsInput.roleId,
            }),
        },
      );

    if (!isDefined(grantedApplicationUniversalIdentifier)) {
      return upsertObjectPermissions();
    }

    await this.applicationGrantRoleEditService.assertCanEditApplicationGrant(
      authContext,
    );

    return this.applicationGrantRoleEditService.withApplicationLock({
      workspaceId: workspace.id,
      applicationUniversalIdentifier: grantedApplicationUniversalIdentifier,
      edit: upsertObjectPermissions,
    });
  }

  @Mutation(() => [RolePermissionFlagDTO])
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async upsertPermissionFlags(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('upsertPermissionFlagsInput')
    upsertPermissionFlagsInput: UpsertPermissionFlagsInput,
  ): Promise<RolePermissionFlagDTO[]> {
    const flatRolePermissionFlags =
      await this.rolePermissionFlagService.upsertPermissionFlags({
        workspaceId: workspace.id,
        input: {
          roleId: upsertPermissionFlagsInput.roleId,
          permissionFlagUniversalIdentifiers:
            upsertPermissionFlagsInput.permissionFlagUniversalIdentifiers ??
            (await this.rolePermissionFlagService.findPermissionFlagUniversalIdentifiersByKeys(
              {
                workspaceId: workspace.id,
                permissionFlagKeys:
                  upsertPermissionFlagsInput.permissionFlagKeys ?? [],
              },
            )),
        },
      });
    const { flatPermissionFlagMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId: workspace.id,
          flatMapsKeys: ['flatPermissionFlagMaps'],
        },
      );

    return flatRolePermissionFlags.map((flatRolePermissionFlag) =>
      fromFlatRolePermissionFlagToRolePermissionFlagDto(
        flatRolePermissionFlag,
        flatPermissionFlagMaps,
      ),
    );
  }

  @Mutation(() => [FieldPermissionDTO])
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async upsertFieldPermissions(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('upsertFieldPermissionsInput')
    upsertFieldPermissionsInput: UpsertFieldPermissionsInput,
  ): Promise<FieldPermissionDTO[]> {
    const flatFieldPermissions =
      await this.fieldPermissionService.upsertFieldPermissions({
        workspaceId: workspace.id,
        input: upsertFieldPermissionsInput,
      });
    return flatFieldPermissions.map(
      fromFlatFieldPermissionToFieldPermissionDto,
    );
  }

  @Mutation(() => UpsertRowLevelPermissionRulesResultDTO)
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async upsertRowLevelPermissionRules(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('input')
    input: UpsertRowLevelPermissionRulesInput,
  ): Promise<UpsertRowLevelPermissionRulesResultDTO> {
    return this.rowLevelPermissionPredicateService.upsertRowLevelPermissionRules(
      {
        workspaceId: workspace.id,
        input,
      },
    );
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async assignRoleToAgent(
    @Args('agentId', { type: () => UUIDScalarType }) agentId: string,
    @Args('roleId', { type: () => UUIDScalarType }) roleId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    await this.agentRoleService.assignRoleToAgent({
      agentId,
      roleId,
      workspaceId,
    });

    return true;
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(ROLE_WRITE_ACCESS_POLICY))
  async removeRoleFromAgent(
    @Args('agentId', { type: () => UUIDScalarType }) agentId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    await this.agentRoleService.removeRoleFromAgent({
      agentId,
      workspaceId,
    });

    return true;
  }

  @ResolveField('canAccessAllAgentChatChannels', () => Boolean, {
    deprecationReason: LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON,
  })
  @UseGuards(NoPermissionGuard)
  getCanAccessAllAgentChatChannels(@Parent() role: RoleDTO): boolean {
    return role.canAccessAllInboxChannels;
  }

  @ResolveField('roleApplications', () => [RoleApplicationDTO])
  @UseGuards(NoPermissionGuard)
  async getRoleApplications(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<RoleApplicationDTO[]> {
    const flatRoleApplications =
      await this.roleApplicationService.findFlatRoleApplicationsByRoleId({
        workspaceId: workspace.id,
        roleId: role.id,
      });

    return flatRoleApplications.map(
      fromFlatRoleApplicationToRoleApplicationDto,
    );
  }

  @ResolveField('manifest', () => RoleManifestScalarType, {
    description: 'The whole role, as saveRole takes it',
  })
  @UseGuards(NoPermissionGuard)
  async getManifest(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<RoleManifest> {
    return this.roleService.getRoleManifest({
      roleId: role.id,
      workspaceId: workspace.id,
    });
  }

  // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
  @ResolveField('areRecordPermissionsEditable', () => Boolean)
  @UseGuards(NoPermissionGuard)
  getAreRecordPermissionsEditable(@Parent() role: RoleDTO): boolean {
    return (
      role.isEditable ||
      role.universalIdentifier === ADMIN_ROLE_UNIVERSAL_IDENTIFIER
    );
  }

  @ResolveField('workspaceMembers', () => [WorkspaceMemberDTO])
  @UseGuards(NoPermissionGuard)
  async getWorkspaceMembersAssignedToRole(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Context() context: { loaders: IDataloaders },
  ): Promise<FlatWorkspaceMember[]> {
    return context.loaders.workspaceMembersByRoleIdLoader.load({
      workspaceId: workspace.id,
      roleId: role.id,
    });
  }

  @ResolveField('agents', () => [AgentDTO])
  @UseGuards(NoPermissionGuard)
  async getAgentsAssignedToRole(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Context() context: { loaders: IDataloaders },
  ): Promise<AgentDTO[]> {
    return context.loaders.agentsByRoleIdLoader.load({
      workspaceId: workspace.id,
      roleId: role.id,
    });
  }

  @ResolveField('apiKeys', () => [ApiKeyForRoleDTO])
  @UseGuards(NoPermissionGuard)
  async getApiKeysAssignedToRole(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Context() context: { loaders: IDataloaders },
  ): Promise<ApiKeyForRoleDTO[]> {
    return context.loaders.apiKeysByRoleIdLoader.load({
      workspaceId: workspace.id,
      roleId: role.id,
    });
  }

  @ResolveField(
    'rowLevelPermissionPredicates',
    () => [RowLevelPermissionPredicateDTO],
    { nullable: true },
  )
  @UseGuards(NoPermissionGuard)
  async getRowLevelPermissionPredicatesForRole(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Context() context: { loaders: IDataloaders },
  ): Promise<RowLevelPermissionPredicateDTO[]> {
    const { rowLevelPermissionPredicates } =
      await context.loaders.rowLevelPermissionsByRoleIdLoader.load({
        workspaceId: workspace.id,
        roleId: role.id,
      });

    return rowLevelPermissionPredicates;
  }

  @ResolveField(
    'rowLevelPermissionPredicateGroups',
    () => [RowLevelPermissionPredicateGroupDTO],
    { nullable: true },
  )
  @UseGuards(NoPermissionGuard)
  async getRowLevelPermissionPredicateGroupsForRole(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Context() context: { loaders: IDataloaders },
  ): Promise<RowLevelPermissionPredicateGroupDTO[]> {
    const { rowLevelPermissionPredicateGroups } =
      await context.loaders.rowLevelPermissionsByRoleIdLoader.load({
        workspaceId: workspace.id,
        roleId: role.id,
      });

    return rowLevelPermissionPredicateGroups;
  }

  @ResolveField('rowLevelPermissionRules', () => [RowLevelPermissionRuleDTO], {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async getRowLevelPermissionRulesForRole(
    @Parent() role: RoleDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Context() context: { loaders: IDataloaders },
  ): Promise<RowLevelPermissionRuleDTO[]> {
    const { rowLevelPermissionRules } =
      await context.loaders.rowLevelPermissionsByRoleIdLoader.load({
        workspaceId: workspace.id,
        roleId: role.id,
      });

    return rowLevelPermissionRules;
  }
}
