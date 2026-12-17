import {
  BadRequestException,
  forwardRef,
  Inject,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  Args,
  Info,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';
import { InjectRepository } from '@nestjs/typeorm';

import crypto from 'crypto';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { msg } from '@lingui/core/macro';
import { type GraphQLResolveInfo } from 'graphql';
import { GraphQLJSONObject } from 'graphql-type-json';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { SupportDriver } from 'src/engine/core-modules/twenty-config/interfaces/support.interface';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { getGraphqlFieldSelections } from 'src/engine/api/graphql/workspace-resolver-builder/utils/get-graphql-field-selections.util';
import { ApiKeyEntity } from 'src/engine/core-modules/api-key/api-key.entity';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { AvailableWorkspaces } from 'src/engine/core-modules/auth/dto/available-workspaces.dto';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { isServerAdminAccessAllowedFromWorkspace } from 'src/engine/core-modules/impersonation/utils/is-server-admin-access-allowed-from-workspace.util';
import { userCanServerImpersonate } from 'src/engine/core-modules/impersonation/utils/user-can-server-impersonate.util';
import { userIsFullAdmin } from 'src/engine/core-modules/impersonation/utils/user-is-full-admin.util';
import { OnboardingStatus } from 'src/engine/core-modules/onboarding/enums/onboarding-status.enum';
import {
  OnboardingService,
  OnboardingStepKeys,
} from 'src/engine/core-modules/onboarding/onboarding.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { buildTwoFactorAuthenticationMethodSummary } from 'src/engine/core-modules/two-factor-authentication/utils/two-factor-authentication-method.presenter';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { DeletedWorkspaceMemberDTO } from 'src/engine/core-modules/user/dtos/deleted-workspace-member.dto';
import { UpdateUserEmailInput } from 'src/engine/core-modules/user/dtos/update-user-email.input';
import { UpdateWorkspaceMemberSettingsInput } from 'src/engine/core-modules/user/dtos/update-workspace-member-settings.input';
import { WorkspaceMemberDTO } from 'src/engine/core-modules/user/dtos/workspace-member.dto';
import { UserService } from 'src/engine/core-modules/user/services/user.service';
import {
  type ToWorkspaceMemberDtoArgs,
  WorkspaceMemberTranspiler,
} from 'src/engine/core-modules/user/services/workspace-member-transpiler.service';
import { UserVarsService } from 'src/engine/core-modules/user/user-vars/services/user-vars.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { userValidator } from 'src/engine/core-modules/user/user.validate';
import { assertWorkspaceMemberUpdateUsesNonCustomFieldsOnly } from 'src/engine/core-modules/user/utils/assert-workspace-member-update-non-custom-fields.util';
import { assertWorkspaceMemberUpdateValuesAreValid } from 'src/engine/core-modules/user/utils/assert-workspace-member-update-values-are-valid.util';
import { trimWorkspaceMemberName } from 'src/engine/core-modules/user/utils/trim-workspace-member-name.util';
import { isWorkspaceSuspended } from 'src/engine/core-modules/workspace/utils/is-workspace-suspended.util';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthApiKey } from 'src/engine/decorators/auth/auth-api-key.decorator';
import { AuthAuthenticatedAt } from 'src/engine/decorators/auth/auth-authenticated-at.decorator';
import { AuthProvider } from 'src/engine/decorators/auth/auth-provider.decorator';
import { AuthImpersonationContext } from 'src/engine/decorators/auth/auth-impersonation-context.decorator';
import { canCredentialAutoLoginIntoWorkspaces } from 'src/engine/core-modules/auth/utils/can-credential-auto-login-into-workspaces.util';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { EmailVerificationExceptionFilter } from 'src/engine/core-modules/email-verification/email-verification-exception-filter.util';
import { TwoFactorAuthenticationExceptionFilter } from 'src/engine/core-modules/two-factor-authentication/two-factor-authentication-exception.filter';
import { TwoFactorAuthenticationService } from 'src/engine/core-modules/two-factor-authentication/two-factor-authentication.service';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthIsUserSession } from 'src/engine/decorators/auth/auth-is-user-session.decorator';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { buildUserSessionRequiredError } from 'src/engine/guards/utils/is-user-session-principal.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { UserWorkspacePermissionsReadService } from 'src/engine/permissions/user-workspace-permissions-read.service';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { fromUserWorkspacePermissionsToUserWorkspacePermissionsDto } from 'src/engine/metadata-modules/role/utils/fromUserWorkspacePermissionsToUserWorkspacePermissionsDto';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { AccountsToReconnectKeys } from 'src/modules/connected-account/types/accounts-to-reconnect-key-value.type';
import { WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

const USER_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: true,
    apiKey: false,
    oauthClient: { withUser: true, withoutUser: false },
    application: { withUser: true, withoutUser: false },
  },
  requiredPermissionFlags: [],
};

const USER_SESSION_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: true,
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [],
};

const getCurrentUserAuthContext = (user: UserEntity, workspaceId: string) => {
  const context = workspaceAuthContextStorage.getStore();

  if (
    context?.type === 'user' &&
    context.user.id === user.id &&
    context.workspace.id === workspaceId &&
    user.currentUserWorkspace?.workspaceId === workspaceId &&
    user.currentUserWorkspace.userId === user.id &&
    context.userWorkspaceId === user.currentUserWorkspace.id &&
    context.workspaceMember.id === context.workspaceMemberId &&
    context.workspaceMember.userId === user.id &&
    !isDefined(context.workspaceMember.deletedAt)
  ) {
    return context;
  }

  return undefined;
};

const getHMACKey = (email?: string, key?: string | null) => {
  if (!email || !key) {
    return null;
  }

  const hmac = crypto.createHmac('sha256', key);

  return hmac.update(email).digest('hex');
};

@MetadataResolver(() => UserEntity)
@UseFilters(PermissionsGraphqlApiExceptionFilter, AuthGraphqlApiExceptionFilter)
export class UserResolver {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly userService: UserService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly onboardingService: OnboardingService,
    private readonly userVarService: UserVarsService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly workspaceMemberTranspiler: WorkspaceMemberTranspiler,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly userWorkspacePermissionsReadService: UserWorkspacePermissionsReadService,
    @Inject(forwardRef(() => TwoFactorAuthenticationService))
    private readonly twoFactorAuthenticationService: TwoFactorAuthenticationService,
  ) {}

  @Query(() => UserEntity)
  @UseGuards(AccessPolicyGuard(USER_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async currentUser(
    @AuthUser() { id: userId }: AuthContextUser,
    @AuthWorkspace({ allowUndefined: true }) workspace: WorkspaceEntity,
    @AuthImpersonationContext()
    impersonationContext: RawAuthContext['impersonationContext'],
    @AuthIsUserSession() isUserSession: boolean,
  ): Promise<UserEntity> {
    const user = await this.userRepository.findOne({
      where: {
        id: userId,
      },
      relations: {
        userWorkspaces: {
          twoFactorAuthenticationMethods: true,
        },
      },
    });

    userValidator.assertIsDefinedOrThrow(
      user,
      new AuthException(
        'UserEntity not found',
        AuthExceptionCode.USER_NOT_FOUND,
      ),
    );

    if (!workspace) {
      return user;
    }

    // The auth context workspace can be a stale cache snapshot right after activateWorkspace ran on another instance (#20322)
    const refreshedWorkspace =
      await this.userService.refreshWorkspaceIfPendingOrOngoingCreation(
        workspace,
      );

    const currentUserWorkspace = user.userWorkspaces.find(
      (userWorkspace) => userWorkspace.workspaceId === refreshedWorkspace.id,
    );

    if (!isDefined(currentUserWorkspace)) {
      throw new Error('Current user workspace not found');
    }

    const userWorkspacePermissions =
      fromUserWorkspacePermissionsToUserWorkspacePermissionsDto(
        await this.userWorkspacePermissionsReadService.findCurrentUserWorkspacePermissions(
          {
            workspace: refreshedWorkspace,
            userWorkspaceId: currentUserWorkspace.id,
          },
        ),
      );

    const twoFactorAuthenticationMethodSummary = isUserSession
      ? buildTwoFactorAuthenticationMethodSummary(
          currentUserWorkspace.twoFactorAuthenticationMethods,
        )
      : undefined;

    return {
      ...user,
      currentUserWorkspace: {
        ...currentUserWorkspace,
        ...userWorkspacePermissions,
        twoFactorAuthenticationMethodSummary,
        isImpersonating: isDefined(impersonationContext),
      },
      currentWorkspace: refreshedWorkspace,
    };
  }

  @ResolveField(() => GraphQLJSONObject, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async userVars(
    @Parent() user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): Promise<Record<string, unknown>> {
    if (!workspace) {
      return {};
    }
    const userVars = await this.userVarService.getAll({
      userId: user.id,
      workspaceId: workspace.id,
    });

    const userVarAllowList: string[] = [
      OnboardingStepKeys.ONBOARDING_CONNECT_ACCOUNT_PENDING,
      OnboardingStepKeys.ONBOARDING_INVITE_TEAM_PENDING,
      AccountsToReconnectKeys.ACCOUNTS_TO_RECONNECT_INSUFFICIENT_PERMISSIONS,
      AccountsToReconnectKeys.ACCOUNTS_TO_RECONNECT_EMAIL_ALIASES,
    ];

    const filteredMap = new Map(
      [...userVars].filter(([key]) => userVarAllowList.includes(key)),
    );

    return Object.fromEntries(filteredMap);
  }

  private async loadWorkspaceMemberRecordFields(
    user: UserEntity,
    authContext: UserWorkspaceAuthContext,
  ) {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const { objectIdByNameSingular } = getWorkspaceContext();
      const permissions =
        user.currentUserWorkspace?.objectRecordsPermissions?.find(
          ({ objectMetadataId }) =>
            objectMetadataId === objectIdByNameSingular.workspaceMember,
        );

      if (!permissions?.canReadSomeRecords) {
        return null;
      }

      const repository =
        this.workspaceOrmManager.getRepository('workspaceMember');
      const select = await repository.findReadableColumnsSelect(
        ({ isActive, type }) =>
          isActive &&
          type !== FieldMetadataType.FILES &&
          type !== FieldMetadataType.TS_VECTOR,
      );

      if (!select.id) {
        return null;
      }

      return repository.findOne({
        where: { id: authContext.workspaceMemberId },
        select,
      });
    }, authContext);
  }

  @ResolveField(() => WorkspaceMemberDTO, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async workspaceMember(
    @Parent() user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
    @AuthIsUserSession() isUserSession: boolean,
    @Info() info: GraphQLResolveInfo,
  ): Promise<WorkspaceMemberDTO | null> {
    if (!workspace) {
      return null;
    }

    const workspaceId = workspace.id;
    const authContext = getCurrentUserAuthContext(user, workspaceId);
    const workspaceMemberEntity =
      authContext?.workspaceMember ??
      (await this.userService.loadWorkspaceMember(user, workspace));

    if (!isDefined(workspaceMemberEntity)) {
      return null;
    }

    const userWorkspace =
      user.currentUserWorkspace?.workspaceId === workspaceId &&
      user.currentUserWorkspace.userId === workspaceMemberEntity.userId
        ? user.currentUserWorkspace
        : await this.userWorkspaceService.getUserWorkspaceForUserOrThrow({
            userId: workspaceMemberEntity.userId,
            workspaceId,
          });

    const shouldLoadRecordFields =
      isUserSession &&
      isDefined(authContext) &&
      !isWorkspaceSuspended(authContext.workspace) &&
      !isDefined(authContext.workspace.deletedAt) &&
      getGraphqlFieldSelections(info).some(
        ({ fieldName }) => fieldName === 'recordFields',
      );

    const [roleOfUserWorkspace, recordFields] = await Promise.all([
      this.rolePermissionsService.findRolesByUserWorkspaceIds({
        userWorkspaceIds: [userWorkspace.id],
        workspaceId,
      }),
      shouldLoadRecordFields
        ? this.loadWorkspaceMemberRecordFields(user, authContext)
        : null,
    ]);

    const userWorkspaceRoles = roleOfUserWorkspace.get(userWorkspace.id);

    if (!isDefined(userWorkspaceRoles)) {
      throw new Error('UserEntity workspace roles not found');
    }

    const member = await this.workspaceMemberTranspiler.toWorkspaceMemberDto({
      workspaceMemberEntity,
      userWorkspace,
      userWorkspaceRoles,
    });

    if (isDefined(recordFields?.avatarUrl)) {
      recordFields.avatarUrl = member.avatarUrl;
    }

    return { ...member, _recordFields: recordFields };
  }

  @ResolveField(() => [WorkspaceMemberDTO], {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async workspaceMembers(
    @Parent() _user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): Promise<WorkspaceMemberDTO[]> {
    if (!workspace) {
      return [];
    }

    const workspaceMemberEntities = await this.userService.loadWorkspaceMembers(
      workspace,
      false,
    );

    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: {
        userId: In(workspaceMemberEntities.map((entity) => entity.userId)),
        workspaceId: workspace.id,
      },
    });

    const userWorkspacesByUserIdMap = new Map<string, UserWorkspaceEntity>(
      userWorkspaces.map((userWorkspace) => [
        userWorkspace.userId,
        userWorkspace,
      ]),
    );

    const rolesByUserWorkspacesMap =
      await this.rolePermissionsService.findRolesByUserWorkspaceIds({
        userWorkspaceIds: userWorkspaces.map(
          (userWorkspace) => userWorkspace.id,
        ),
        workspaceId: workspace.id,
      });

    const toWorkspaceMemberDtoArgs =
      workspaceMemberEntities.map<ToWorkspaceMemberDtoArgs>(
        (workspaceMemberEntity) => {
          const userWorkspace = userWorkspacesByUserIdMap.get(
            workspaceMemberEntity.userId,
          );

          if (!isDefined(userWorkspace)) {
            throw new Error('UserEntity workspace not found');
          }

          const userWorkspaceRoles = rolesByUserWorkspacesMap.get(
            userWorkspace.id,
          );

          if (!isDefined(userWorkspaceRoles)) {
            throw new Error('UserEntity workspace roles not found');
          }

          return {
            userWorkspace,
            userWorkspaceRoles,
            workspaceMemberEntity,
          };
        },
      );

    return this.workspaceMemberTranspiler.toWorkspaceMemberDtos(
      toWorkspaceMemberDtoArgs,
    );
  }

  @ResolveField(() => [DeletedWorkspaceMemberDTO], {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async deletedWorkspaceMembers(
    @Parent() _user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): Promise<DeletedWorkspaceMemberDTO[]> {
    if (!workspace) {
      return [];
    }

    const workspaceMemberEntities =
      await this.userService.loadDeletedWorkspaceMembersOnly(workspace);

    return this.workspaceMemberTranspiler.toDeletedWorkspaceMemberDtos(
      workspaceMemberEntities,
      workspace.id,
    );
  }

  @ResolveField(() => Boolean, {
    name: 'hasPassword',
  })
  @UseGuards(NoPermissionGuard)
  hasPassword(@Parent() user: UserEntity): boolean {
    return isDefined(user.passwordHash);
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  canAccessFullAdminPanel(
    @Parent() user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): boolean {
    return (
      userIsFullAdmin(user) &&
      isServerAdminAccessAllowedFromWorkspace({
        workspaceId: workspace?.id,
        serverAdminWorkspaceId: this.twentyConfigService.get(
          'SERVER_ADMIN_WORKSPACE_ID',
        ),
      })
    );
  }

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  canImpersonate(
    @Parent() user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): boolean {
    return (
      userCanServerImpersonate(user) &&
      isServerAdminAccessAllowedFromWorkspace({
        workspaceId: workspace?.id,
        serverAdminWorkspaceId: this.twentyConfigService.get(
          'SERVER_ADMIN_WORKSPACE_ID',
        ),
      })
    );
  }

  @ResolveField(() => Boolean)
  @UseGuards(AccessPolicyGuard(USER_SESSION_ACCESS_POLICY))
  async canDeleteUser(
    @Parent() user: UserEntity,
    @AuthProvider() authProvider: AuthProviderEnum,
  ): Promise<boolean> {
    return this.userService.canDeleteUserWithAuthProvider({
      userId: user.id,
      authProvider,
    });
  }

  @ResolveField(() => String, {
    nullable: true,
  })
  @UseGuards(AccessPolicyGuard(USER_SESSION_ACCESS_POLICY))
  supportUserHash(@Parent() parent: UserEntity): string | null {
    if (
      this.twentyConfigService.get('SUPPORT_DRIVER') !== SupportDriver.FRONT
    ) {
      return null;
    }
    const key = this.twentyConfigService.get('SUPPORT_FRONT_HMAC_KEY');

    return getHMACKey(parent.email, key);
  }

  @Mutation(() => UserEntity)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: { server: true, workspace: false },
          playground: false,
          workspaceAgnostic: true,
        },
        apiKey: false,
        oauthClient: false,
        application: false,
      },
      requiredPermissionFlags: [],
    }),
  )
  @AllowSuspendedWorkspace()
  async deleteUser(
    @AuthUser() { id: userId }: AuthContextUser,
    @AuthProvider() authProvider: AuthProviderEnum,
  ) {
    return this.userService.deleteUser({ userId, authProvider });
  }

  @Mutation(() => UserWorkspaceEntity)
  @UseGuards(AccessPolicyGuard(USER_ACCESS_POLICY), CustomPermissionGuard)
  @AllowSuspendedWorkspace()
  async deleteUserFromWorkspace(
    @Args('workspaceMemberIdToDelete') workspaceMemberIdToDelete: string,
    @AuthUser() { id: userId }: AuthContextUser,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthWorkspace()
    workspace: WorkspaceEntity,
    @AuthApiKey() apiKey: ApiKeyEntity | undefined,
    @AuthIsUserSession() isUserSession: boolean,
  ) {
    if (!workspace) {
      throw new AuthException(
        'Workspace not found',
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    const { removedUserWorkspace } =
      await this.userService.removeWorkspaceMember({
        workspaceId: workspace.id,
        workspaceMemberId: workspaceMemberIdToDelete,
        actingUserId: userId,
        actingUserWorkspaceId: userWorkspaceId,
        authContext: workspaceAuthContextStorage.getStore(),
        // removing oneself may delete the account, so only the person can do it, not an application
        selfRemoval: isUserSession
          ? { isAllowed: true }
          : { isAllowed: false, refusal: buildUserSessionRequiredError() },
      });

    return removedUserWorkspace;
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: true,
          playground: true,
          workspaceAgnostic: false,
        },
        apiKey: true,
        oauthClient: true,
        application: true,
      },
      requiredPermissionFlags: [],
    }),
    CustomPermissionGuard,
  )
  @AllowSuspendedWorkspace()
  async updateWorkspaceMemberSettings(
    @Args('input') input: UpdateWorkspaceMemberSettingsInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true }) userWorkspaceId?: string,
    @AuthApiKey() apiKey?: ApiKeyEntity,
    @AuthWorkspaceMemberId() authenticatedWorkspaceMemberId?: string,
    @AuthUser({ allowUndefined: true }) user?: AuthContextUser | null,
  ): Promise<boolean> {
    let isUpdatingSelf =
      isDefined(authenticatedWorkspaceMemberId) &&
      authenticatedWorkspaceMemberId === input.workspaceMemberId;

    // for signup
    if (!isUpdatingSelf && isDefined(user?.id) && !isDefined(apiKey)) {
      const targetWorkspaceMember =
        await this.userWorkspaceService.getWorkspaceMemberOrThrow({
          workspaceMemberId: input.workspaceMemberId,
          workspaceId: workspace.id,
        });

      isUpdatingSelf = targetWorkspaceMember.userId === user.id;
    }

    const canUpdateWorkspaceMember =
      isUpdatingSelf ||
      (await this.settingPermissionsService.hasPermissionFlag({
        authContext: workspaceAuthContextStorage.getStore(),
        permissionFlag: PermissionFlagType.WORKSPACE_MEMBERS,
      }));

    if (!canUpdateWorkspaceMember) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
        {
          userFriendlyMessage: msg`You do not have permission to update this workspace member.`,
        },
      );
    }

    const update = isDefined(input.update.name)
      ? { ...input.update, name: trimWorkspaceMemberName(input.update.name) }
      : input.update;

    assertWorkspaceMemberUpdateUsesNonCustomFieldsOnly({ update });

    assertWorkspaceMemberUpdateValuesAreValid({ update });

    const workspaceMemberRepository =
      await this.workspaceOrmManager.executeInWorkspaceContext(async () =>
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        ),
      );

    const workspaceMember =
      await this.workspaceOrmManager.executeInWorkspaceContext(() =>
        workspaceMemberRepository.findOne({
          where: {
            id: input.workspaceMemberId,
          },
        }),
      );

    if (!isDefined(workspaceMember)) {
      throw new BadRequestException('Workspace member not found');
    }

    const workspaceMemberUpdatePayload: Partial<WorkspaceMemberWorkspaceEntity> =
      {
        id: workspaceMember.id,
        ...(update as Partial<WorkspaceMemberWorkspaceEntity>),
      };

    await this.workspaceOrmManager.executeInWorkspaceContext(() =>
      workspaceMemberRepository.save(workspaceMemberUpdatePayload),
    );

    await this.onboardingService.completeOnboardingProfileStepIfNameProvided({
      userId: workspaceMember.userId,
      workspaceId: workspace.id,
      firstName: workspaceMemberUpdatePayload.name?.firstName,
      lastName: workspaceMemberUpdatePayload.name?.lastName,
    });

    const targetUserWorkspace =
      await this.userWorkspaceService.getUserWorkspaceForUserOrThrow({
        userId: workspaceMember.userId,
        workspaceId: workspace.id,
      });

    if (isDefined(input.update.locale)) {
      await this.userWorkspaceService.updateUserWorkspaceLocaleForUserWorkspace(
        {
          locale: input.update.locale as UserWorkspaceEntity['locale'],
          userWorkspaceId: targetUserWorkspace.id,
        },
      );
    }

    return true;
  }

  @ResolveField(() => OnboardingStatus, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async onboardingStatus(
    @Parent() user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): Promise<OnboardingStatus | null> {
    if (!workspace) {
      return null;
    }

    return this.onboardingService.getOnboardingStatus({
      userId: user.id,
      workspaceId: workspace.id,
    });
  }

  @ResolveField(() => OnboardingStatus, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async previousOnboardingStatus(
    @Parent() user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): Promise<OnboardingStatus | null> {
    if (!workspace) {
      return null;
    }

    return this.onboardingService.getPreviousReversibleOnboardingStatus({
      userId: user.id,
      workspaceId: workspace.id,
    });
  }

  @ResolveField(() => Boolean, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async isWorkspaceCreator(
    @Parent() user: UserEntity,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ): Promise<boolean | null> {
    if (!workspace) {
      return null;
    }

    return this.userWorkspaceService.isWorkspaceCreator({
      userId: user.id,
      workspaceId: workspace.id,
    });
  }

  @ResolveField(() => WorkspaceEntity, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async currentWorkspace(
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
  ) {
    if (!isDefined(workspace)) {
      return null;
    }

    return this.userService.refreshWorkspaceIfPendingOrOngoingCreation(
      workspace,
    );
  }

  @ResolveField(() => [UserWorkspaceEntity], {
    nullable: false,
  })
  @UseGuards(AccessPolicyGuard(USER_SESSION_ACCESS_POLICY))
  async workspaces(@Parent() user: UserEntity) {
    return user.userWorkspaces;
  }

  // Same rows as the workspaces field under the entity's own name, so guarding only one leaves the other answering.
  @ResolveField(() => [UserWorkspaceEntity], {
    name: 'userWorkspaces',
    nullable: false,
  })
  @UseGuards(AccessPolicyGuard(USER_SESSION_ACCESS_POLICY))
  async userWorkspacesField(@Parent() user: UserEntity) {
    return user.userWorkspaces;
  }

  @ResolveField(() => AvailableWorkspaces)
  @UseGuards(AccessPolicyGuard(USER_SESSION_ACCESS_POLICY))
  async availableWorkspaces(
    @AuthUser() user: AuthContextUser,
    @AuthProvider() authProvider: AuthProviderEnum,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
    @AuthAuthenticatedAt() authenticatedAt: Date | undefined,
  ): Promise<AvailableWorkspaces> {
    return this.userWorkspaceService.setLoginTokenToAvailableWorkspacesWhenAuthProviderMatch(
      await this.userWorkspaceService.findAvailableWorkspacesByEmail(
        user.email,
      ),
      user,
      authProvider,
      canCredentialAutoLoginIntoWorkspaces({
        isWorkspaceScopedCredential: isDefined(workspace),
        authenticatedAt,
        autoLoginWindow: this.twentyConfigService.get(
          'WORKSPACE_AUTO_LOGIN_WINDOW',
        ),
        now: new Date(),
      }),
    );
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: false,
          playground: false,
          workspaceAgnostic: false,
        },
        apiKey: false,
        oauthClient: false,
        application: false,
      },
      requiredPermissionFlags: [PermissionFlagType.PROFILE_INFORMATION],
    }),
  )
  @UseFilters(
    EmailVerificationExceptionFilter,
    TwoFactorAuthenticationExceptionFilter,
  )
  async updateUserEmail(
    @Args() { newEmail, verifyEmailRedirectPath, otp }: UpdateUserEmailInput,
    @AuthUser() user: AuthContextUser,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    const editableFields = workspace.editableProfileFields || [];

    if (!editableFields.includes('email')) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
      );
    }

    await this.twoFactorAuthenticationService.assertStepUpAuthenticationIfEnabledOrThrow(
      {
        userId: user.id,
        workspaceId: workspace.id,
        otp,
        otpRequiredMessage: msg`Enter your two-factor authentication code to change your email.`,
      },
    );

    await this.userService.updateUserEmail({
      user,
      workspace,
      newEmail,
      verifyEmailRedirectPath,
    });

    return true;
  }
}
