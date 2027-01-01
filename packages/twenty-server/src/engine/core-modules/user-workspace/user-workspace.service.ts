import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import {
  type InboxAttentionPreferences,
  type InboxPreferenceScope,
  parseInboxAttentionPreferences,
} from 'twenty-shared/ai';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
import { FileFolder, OpenRecordIn } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  isDefined,
  typedObjectEntries,
} from 'twenty-shared/utils';
import { In, IsNull, type QueryRunner, type Repository } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { FileStorageExceptionCode } from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';

import { type AppTokenEntity } from 'src/engine/core-modules/app-token/app-token.entity';
import { ApprovedAccessDomainService } from 'src/engine/core-modules/approved-access-domain/services/approved-access-domain.service';
import { getJoinableWorkspacesFromApprovedAccessDomains } from 'src/engine/core-modules/approved-access-domain/utils/get-joinable-workspaces-from-approved-access-domains.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type AvailableWorkspace } from 'src/engine/core-modules/auth/dto/available-workspaces.dto';
import { LoginTokenService } from 'src/engine/core-modules/auth/token/services/login-token.service';
import { BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FileCorePictureService } from 'src/engine/core-modules/file/file-core-picture/services/file-core-picture.service';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { OnboardingService } from 'src/engine/core-modules/onboarding/onboarding.service';
import { type InboxNotificationSettings } from 'src/engine/core-modules/user-workspace/types/inbox-notification-settings.type';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { isServerAdminAtWorkspaceLimit } from 'src/engine/core-modules/user-workspace/utils/is-server-admin-at-workspace-limit.util';
import { assertUserWorkspaceIsNotSuspendedOrThrow } from 'src/engine/core-modules/user-workspace/utils/assert-user-workspace-is-not-suspended-or-throw.util';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceInvitationService } from 'src/engine/core-modules/workspace-invitation/services/workspace-invitation.service';
import { WorkspaceDiscoverability } from 'src/engine/core-modules/workspace/types/workspace-discoverability.type';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { workspaceValidator } from 'src/engine/core-modules/workspace/workspace.validate';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { RoleTargetEntity } from 'src/engine/metadata-modules/role-target/role-target.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { PRIVATABLE_METADATA_NAMES } from 'src/engine/permissions/metadata-permissions/constants/privatable-metadata-names.constant';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';
import { assert } from 'src/utils/assert';
import { getDomainFromEmailOrThrow } from 'src/utils/get-domain-from-email-or-throw';

export class UserWorkspaceService {
  private readonly logger = new Logger(UserWorkspaceService.name);

  constructor(
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectWorkspaceScopedRepository(RoleTargetEntity)
    private readonly roleTargetRepository: WorkspaceScopedRepository<RoleTargetEntity>,
    private readonly workspaceInvitationService: WorkspaceInvitationService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly loginTokenService: LoginTokenService,
    private readonly approvedAccessDomainService: ApprovedAccessDomainService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly roleAssignmentWriteService: RoleAssignmentWriteService,
    private readonly fileCorePictureService: FileCorePictureService,
    private readonly fileUrlService: FileUrlService,
    private readonly onboardingService: OnboardingService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly billingSeatService: BillingSeatService,
  ) {}

  async findById(id: string): Promise<UserWorkspaceEntity | null> {
    return this.userWorkspaceRepository.findOne({ where: { id } });
  }

  async isWorkspaceCreator({
    userId,
    workspaceId,
  }: {
    userId: string;
    workspaceId: string;
  }): Promise<boolean> {
    const earliestUserWorkspace = await this.userWorkspaceRepository.findOne({
      where: { workspaceId },
      order: { createdAt: 'ASC' },
      withDeleted: true,
    });

    return earliestUserWorkspace?.userId === userId;
  }

  async updateUserWorkspaceLocaleForUserWorkspace({
    locale,
    userWorkspaceId,
  }: {
    locale: UserWorkspaceEntity['locale'];
    userWorkspaceId: string;
  }): Promise<void> {
    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: {
        id: userWorkspaceId,
      },
    });

    if (!isDefined(userWorkspace)) {
      return;
    }

    userWorkspace.locale = locale;
    await this.userWorkspaceRepository.save(userWorkspace);

    await this.coreEntityCacheService.invalidate(
      'userWorkspaceEntity',
      userWorkspaceId,
    );
  }

  async updateInboxNotificationSettings({
    workspaceId,
    userWorkspaceId,
    isInboxNotificationPreviewEnabled,
  }: InboxNotificationSettings & {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<UserWorkspaceEntity> {
    await this.userWorkspaceRepository.update(
      { id: userWorkspaceId, workspaceId },
      { isInboxNotificationPreviewEnabled },
    );

    return this.userWorkspaceRepository.findOneOrFail({
      where: { id: userWorkspaceId, workspaceId },
    });
  }

  getInboxAttentionPreferences(
    userWorkspace: Pick<
      UserWorkspaceEntity,
      'id' | 'inboxAttentionPreferences'
    >,
  ): InboxAttentionPreferences {
    const storedPreferences = parseInboxAttentionPreferences(
      userWorkspace.inboxAttentionPreferences,
    );

    if (
      isDefined(userWorkspace.inboxAttentionPreferences) &&
      !isDefined(storedPreferences)
    ) {
      this.logger.warn(
        `Ignoring corrupt inbox attention preferences of user workspace ${userWorkspace.id}`,
      );
    }

    return storedPreferences ?? {};
  }

  async setInboxAttentionPreferences({
    workspaceId,
    userWorkspaceId,
    memberPreferences,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    memberPreferences: InboxPreferenceScope;
  }): Promise<UserWorkspaceEntity> {
    await this.userWorkspaceRepository.update(
      { id: userWorkspaceId, workspaceId },
      { inboxAttentionPreferences: { member: memberPreferences } },
    );

    return this.userWorkspaceRepository.findOneOrFail({
      where: { id: userWorkspaceId, workspaceId },
    });
  }

  async findInboxNotificationSettingsByUserId({
    workspaceId,
    userIds,
  }: {
    workspaceId: string;
    userIds: string[];
  }): Promise<
    Partial<
      Record<
        string,
        InboxNotificationSettings &
          Pick<UserWorkspaceEntity, 'inboxAttentionPreferences'>
      >
    >
  > {
    if (userIds.length === 0) {
      return {};
    }

    const userWorkspaces = await this.userWorkspaceRepository.find({
      select: {
        id: true,
        userId: true,
        isInboxNotificationPreviewEnabled: true,
        inboxAttentionPreferences: true,
      },
      where: { workspaceId, userId: In(userIds), suspendedAt: IsNull() },
    });

    return Object.fromEntries(
      userWorkspaces.map((userWorkspace) => [
        userWorkspace.userId,
        {
          ...userWorkspace,
          inboxAttentionPreferences:
            this.getInboxAttentionPreferences(userWorkspace),
        },
      ]),
    );
  }

  async create(
    {
      userId,
      workspaceId,
      isExistingUser,
      pictureUrl,
      applicationUniversalIdentifier,
      locale,
    }: {
      userId: string;
      workspaceId: string;
      isExistingUser: boolean;
      pictureUrl?: string;
      applicationUniversalIdentifier?: string;
      locale?: UserWorkspaceEntity['locale'];
    },
    queryRunner?: QueryRunner,
  ): Promise<UserWorkspaceEntity> {
    const defaultAvatarFileId = await this.computeDefaultAvatarFileId({
      userId,
      workspaceId,
      isExistingUser,
      pictureUrl,
      applicationUniversalIdentifier,
      queryRunner,
    });

    const userWorkspace = this.userWorkspaceRepository.create({
      userId,
      workspaceId,
      defaultAvatarFileId,
      locale: locale ?? SOURCE_LOCALE,
    });

    return queryRunner
      ? queryRunner.manager.save(UserWorkspaceEntity, userWorkspace)
      : this.userWorkspaceRepository.save(userWorkspace);
  }

  async createWorkspaceMember(
    workspaceId: string,
    user: Pick<
      UserEntity,
      'id' | 'firstName' | 'lastName' | 'email' | 'locale'
    >,
  ) {
    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      const existingWorkspaceMembers = await workspaceMemberRepository.find({
        where: { userId: user.id },
      });

      if (existingWorkspaceMembers.length > 0) {
        return;
      }

      const userWorkspace = await this.userWorkspaceRepository.findOneOrFail({
        where: {
          userId: user.id,
          workspaceId,
        },
      });

      await workspaceMemberRepository.insert({
        name: {
          firstName: user.firstName,
          lastName: user.lastName,
        },
        colorScheme: 'System',
        uiScale: 'Default',
        openRecordIn: OpenRecordIn.SIDE_PANEL,
        userId: user.id,
        userEmail: user.email,
        avatarUrl: isDefined(userWorkspace.defaultAvatarFileId)
          ? this.fileUrlService.getLegacyWorkspaceMemberAvatarUrl({
              fileId: userWorkspace.defaultAvatarFileId,
              fileFolder: FileFolder.CorePicture,
            })
          : null,
        locale: (user.locale ?? SOURCE_LOCALE) as keyof typeof APP_LOCALES,
      });

      const workspaceMember = await workspaceMemberRepository.find({
        where: {
          userId: user.id,
        },
      });

      assert(
        workspaceMember?.length === 1,
        `Error while creating workspace member ${user.email} on workspace ${workspaceId}`,
      );
    }, authContext);
  }

  async assertUserCanJoinNewWorkspaceOrThrow(user: UserEntity): Promise<void> {
    const isAtWorkspaceLimit = isServerAdminAtWorkspaceLimit({
      user,
      userWorkspaceCount: await this.countUserWorkspaces(user.id),
      isServerAdminLimitedToOneWorkspace: this.twentyConfigService.get(
        'IS_SERVER_ADMIN_LIMITED_TO_ONE_WORKSPACE',
      ),
    });

    if (!isAtWorkspaceLimit) {
      return;
    }

    throw new AuthException(
      'Accounts with admin panel or impersonation access cannot join another workspace on this server',
      AuthExceptionCode.FORBIDDEN_EXCEPTION,
      {
        userFriendlyMessage: msg`Accounts with admin panel or impersonation access cannot join another workspace on this server.`,
      },
    );
  }

  async addUserToWorkspaceIfUserNotInWorkspace(
    user: UserEntity,
    workspace: WorkspaceEntity,
    roleId?: string | null,
  ) {
    const existingUserWorkspace = await this.checkUserWorkspaceExists(
      user.id,
      workspace.id,
    );

    if (existingUserWorkspace) {
      assertUserWorkspaceIsNotSuspendedOrThrow({
        userWorkspace: existingUserWorkspace,
      });

      return;
    }

    await this.assertUserCanJoinNewWorkspaceOrThrow(user);

    const resolvedRoleId = await this.resolveRoleIdForNewMember(
      roleId,
      workspace,
    );

    await this.billingSeatService.addMemberWithinSeatLimit({
      workspaceId: workspace.id,
      addMember: async () => {
        const userWorkspace = await this.create({
          userId: user.id,
          workspaceId: workspace.id,
          isExistingUser: true,
          locale: user.locale,
        });

        try {
          await this.roleAssignmentWriteService.assignRoleToUserWorkspaces({
            workspaceId: workspace.id,
            userWorkspaceIds: [userWorkspace.id],
            roleId: resolvedRoleId,
          });

          await this.createWorkspaceMember(workspace.id, user);
        } catch (error) {
          await this.deleteUserWorkspace({
            userWorkspaceId: userWorkspace.id,
            workspaceId: workspace.id,
          });

          throw error;
        }
      },
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspace.id, [
      'flatWorkspaceMemberMaps',
    ]);

    await this.workspaceInvitationService.invalidateWorkspaceInvitation(
      workspace.id,
      user.email,
    );

    await this.onboardingService.setOnboardingCreateProfilePending({
      userId: user.id,
      workspaceId: workspace.id,
      value: true,
    });
  }

  private async resolveRoleIdForNewMember(
    roleId: string | null | undefined,
    workspace: WorkspaceEntity,
  ): Promise<string> {
    const resolvedRoleId = roleId ?? workspace.defaultRoleId;

    if (!isDefined(resolvedRoleId)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.DEFAULT_ROLE_NOT_FOUND,
        PermissionsExceptionCode.DEFAULT_ROLE_NOT_FOUND,
      );
    }

    await this.roleAssignmentWriteService.assertRoleAssignableToUsersOrThrow({
      roleId: resolvedRoleId,
      workspaceId: workspace.id,
    });

    return resolvedRoleId;
  }

  public async getUserCount(workspaceId: string): Promise<number | undefined> {
    return await this.userWorkspaceRepository.countBy({
      workspaceId,
    });
  }

  async checkUserWorkspaceExists(
    userId: string,
    workspaceId: string,
  ): Promise<UserWorkspaceEntity | null> {
    return this.userWorkspaceRepository.findOneBy({
      userId,
      workspaceId,
    });
  }

  async checkUserWorkspaceExistsByEmail(email: string, workspaceId: string) {
    return this.userWorkspaceRepository.exists({
      where: {
        workspaceId,
        user: {
          email,
        },
      },
      relations: {
        user: true,
      },
    });
  }

  async findFirstWorkspaceByUserId(userId: string) {
    const user = await this.userRepository.findOne({
      where: {
        id: userId,
      },
      relations: { userWorkspaces: { workspace: true } },
      order: {
        userWorkspaces: {
          workspace: {
            createdAt: 'ASC',
          },
        },
      },
    });

    const workspace = user?.userWorkspaces?.[0]?.workspace;

    assertIsDefinedOrThrow(
      workspace,
      new AuthException(
        'Workspace not found',
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      ),
    );

    return workspace;
  }

  async countUserWorkspaces(userId: string): Promise<number> {
    return await this.userWorkspaceRepository.count({ where: { userId } });
  }

  async deleteUserWorkspace({
    userWorkspaceId,
    workspaceId,
    softDelete = false,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
    softDelete?: boolean;
  }): Promise<void> {
    if (softDelete) {
      // roleTarget has no deletedAt column, so its rows stay and access is gated by the soft-deleted userWorkspace.
      await this.userWorkspaceRepository.softDelete({ id: userWorkspaceId });
    } else {
      await this.roleTargetRepository.delete(workspaceId, { userWorkspaceId }); // TODO remove once userWorkspace foreign key is added on roleTarget
      await this.userWorkspaceRepository.delete({ id: userWorkspaceId });
      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatRoleTargetMaps',
        'userApplicationVariableValueMaps',
        ...typedObjectEntries(PRIVATABLE_METADATA_NAMES).map(([metadataName]) =>
          getMetadataFlatEntityMapsKey(metadataName),
        ),
      ]);
    }

    await this.coreEntityCacheService.invalidate(
      'userWorkspaceEntity',
      userWorkspaceId,
    );
    await this.workspaceCacheService.flush(workspaceId, [
      'flatWorkspaceMemberMaps',
    ]);
  }

  async findAvailableWorkspacesByEmail(email: string) {
    const user = await this.userRepository.findOne({
      where: {
        email,
      },
      relations: {
        userWorkspaces: {
          workspace: {
            workspaceSsoIdentityProviders: true,
            approvedAccessDomains: true,
          },
        },
      },
    });

    // HIDDEN workspaces are never advertised in the root-domain picker, even to members: they sign in from the workspace URL.
    const alreadyMemberWorkspaces = user
      ? user.userWorkspaces
          .filter(({ suspendedAt }) => !isDefined(suspendedAt))
          .map(({ workspace }) => ({ workspace }))
          .filter(
            ({ workspace }) =>
              workspace.workspaceDiscoverability !==
              WorkspaceDiscoverability.HIDDEN,
          )
      : [];

    // Includes suspended memberships, which must not be offered as workspaces to join
    const alreadyMemberWorkspacesIds =
      user?.userWorkspaces.map(({ workspace }) => workspace.id) ?? [];

    // Email-domain discovery is the only "listing" source: PUBLIC only.
    const workspacesFromApprovedAccessDomain = this.twentyConfigService.get(
      'IS_EMAIL_VERIFICATION_REQUIRED',
    )
      ? getJoinableWorkspacesFromApprovedAccessDomains({
          approvedAccessDomains:
            await this.approvedAccessDomainService.findValidatedApprovedAccessDomainWithWorkspacesAndSsoIdentityProvidersDomain(
              getDomainFromEmailOrThrow(email),
            ),
          alreadyMemberWorkspaceIds: alreadyMemberWorkspacesIds,
        })
      : [];

    const workspacesFromApprovedAccessDomainIds =
      workspacesFromApprovedAccessDomain.map(({ workspace }) => workspace.id);

    // HIDDEN only removes the picker; invitation links carry their own token.
    const workspacesFromInvitations = (
      await this.workspaceInvitationService.findInvitationsByEmail(email)
    )
      .filter(
        ({ workspace }) =>
          ![
            ...alreadyMemberWorkspacesIds,
            ...workspacesFromApprovedAccessDomainIds,
          ].includes(workspace.id) &&
          workspace.workspaceDiscoverability !==
            WorkspaceDiscoverability.HIDDEN,
      )
      .map((appToken) => ({
        workspace: appToken.workspace,
        appToken,
      }));

    return {
      availableWorkspacesForSignIn: alreadyMemberWorkspaces,
      availableWorkspacesForSignUp: [
        ...workspacesFromApprovedAccessDomain,
        ...workspacesFromInvitations,
      ],
    };
  }

  async getUserWorkspaceForUser({
    userId,
    workspaceId,
    relations = ['twoFactorAuthenticationMethods'],
  }: {
    userId: string;
    workspaceId: string;
    relations?: string[];
  }): Promise<UserWorkspaceEntity | null> {
    return this.userWorkspaceRepository.findOne({
      where: {
        userId,
        workspaceId,
      },
      relations,
    });
  }

  async getUserWorkspaceForUserOrThrow({
    userId,
    workspaceId,
    relations = ['twoFactorAuthenticationMethods'],
  }: {
    userId: string;
    workspaceId: string;
    relations?: string[];
  }): Promise<UserWorkspaceEntity> {
    const userWorkspace = await this.getUserWorkspaceForUser({
      userId,
      workspaceId,
      relations,
    });

    if (!isDefined(userWorkspace)) {
      throw new Error('User workspace not found');
    }

    return userWorkspace;
  }

  async getWorkspaceMember({
    workspaceMemberId,
    workspaceId,
  }: {
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<WorkspaceMemberWorkspaceEntity | null> {
    const authContext = buildSystemAuthContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      return workspaceMemberRepository.findOne({
        where: {
          id: workspaceMemberId,
        },
      });
    }, authContext);
  }

  async getWorkspaceMemberOrThrow({
    workspaceMemberId,
    workspaceId,
  }: {
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<WorkspaceMemberWorkspaceEntity> {
    const workspaceMember = await this.getWorkspaceMember({
      workspaceMemberId,
      workspaceId,
    });

    if (!isDefined(workspaceMember)) {
      throw new Error('Workspace member not found');
    }

    return workspaceMember;
  }

  private async computeDefaultAvatarFileId({
    userId,
    workspaceId,
    isExistingUser,
    pictureUrl,
    applicationUniversalIdentifier,
    queryRunner,
  }: {
    userId: string;
    workspaceId: string;
    isExistingUser: boolean;
    pictureUrl?: string;
    applicationUniversalIdentifier?: string;
    queryRunner?: QueryRunner;
  }): Promise<string | undefined> {
    if (isExistingUser) {
      // No filter on defaultAvatarFileId: the column is hidden from the entity until its slow upgrade has run
      const userWorkspaces = await this.userWorkspaceRepository.find({
        where: { userId },
        order: { createdAt: 'ASC' },
      });

      const userWorkspace = userWorkspaces.find((candidate) =>
        isDefined(candidate.defaultAvatarFileId),
      );

      if (!isDefined(userWorkspace?.defaultAvatarFileId)) {
        return;
      }

      try {
        const savedFile =
          await this.fileCorePictureService.copyWorkspaceMemberProfilePicture({
            sourceWorkspaceId: userWorkspace.workspaceId,
            sourceFileId: userWorkspace.defaultAvatarFileId,
            targetWorkspaceId: workspaceId,
            targetApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
            queryRunner,
          });

        return savedFile.id;
      } catch (error) {
        if (error.code === FileStorageExceptionCode.FILE_NOT_FOUND) {
          return;
        }
        throw error;
      }
    }

    if (!isDefined(pictureUrl) || pictureUrl === '') {
      return;
    }

    const savedFile =
      await this.fileCorePictureService.uploadWorkspaceMemberProfilePictureFromUrl(
        {
          imageUrl: pictureUrl,
          workspaceId,
          applicationUniversalIdentifier,
          queryRunner,
        },
      );

    return savedFile?.id;
  }

  async castWorkspaceToAvailableWorkspace(workspace: WorkspaceEntity) {
    return {
      id: workspace.id,
      displayName: workspace.displayName,
      workspaceUrls: this.workspaceDomainsService.getWorkspaceUrls(workspace),
      logo: isDefined(workspace.logoFileId)
        ? await this.fileUrlService.signFileByIdUrl({
            fileId: workspace.logoFileId,
            workspaceId: workspace.id,
            fileFolder: FileFolder.CorePicture,
          })
        : '',
      sso:
        workspace.workspaceSsoIdentityProviders?.reduce(
          (acc, identityProvider) =>
            acc.concat(
              identityProvider.status === 'Inactive'
                ? []
                : [
                    {
                      id: identityProvider.id,
                      name: identityProvider.name,
                      issuer: identityProvider.issuer,
                      type: identityProvider.type,
                      status: identityProvider.status,
                    },
                  ],
            ),
          [] as AvailableWorkspace['sso'],
        ) ?? [],
    };
  }

  async setLoginTokenToAvailableWorkspacesWhenAuthProviderMatch(
    availableWorkspaces: {
      availableWorkspacesForSignUp: Array<{
        workspace: WorkspaceEntity;
        appToken?: AppTokenEntity;
      }>;
      availableWorkspacesForSignIn: Array<{
        workspace: WorkspaceEntity;
        appToken?: AppTokenEntity;
      }>;
    },
    user: Pick<UserEntity, 'email' | 'isEmailVerified'>,
    authProvider: AuthProviderEnum,
    canAutoLoginIntoWorkspaces = true,
  ) {
    const shouldHideInvitations = !user.isEmailVerified;

    const availableWorkspacesForSignUpToList = shouldHideInvitations
      ? availableWorkspaces.availableWorkspacesForSignUp.filter(
          ({ appToken }) => !isDefined(appToken),
        )
      : availableWorkspaces.availableWorkspacesForSignUp;

    const [availableWorkspacesForSignUp, availableWorkspacesForSignIn] =
      await Promise.all([
        Promise.all(
          availableWorkspacesForSignUpToList.map(
            async ({ workspace, appToken }) => {
              return {
                ...(await this.castWorkspaceToAvailableWorkspace(workspace)),
                ...(appToken ? { personalInviteToken: appToken.value } : {}),
              };
            },
          ),
        ),
        Promise.all(
          availableWorkspaces.availableWorkspacesForSignIn.map(
            async ({ workspace }) => {
              return {
                ...(await this.castWorkspaceToAvailableWorkspace(workspace)),
                loginToken:
                  canAutoLoginIntoWorkspaces &&
                  workspaceValidator.isAuthEnabled(authProvider, workspace)
                    ? (
                        await this.loginTokenService.generateLoginToken(
                          user.email,
                          workspace.id,
                          authProvider,
                        )
                      ).token
                    : undefined,
              };
            },
          ),
        ),
      ]);

    return {
      availableWorkspacesForSignUp,
      availableWorkspacesForSignIn,
    };
  }

  public async getActiveUserWorkspaceCountTotal(): Promise<number> {
    const count = await this.userWorkspaceRepository.count({
      where: { deletedAt: IsNull() },
    });

    return Math.max(1, count);
  }
}
