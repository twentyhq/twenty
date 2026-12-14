import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { TWENTY_ICONS_BASE_URL } from 'twenty-shared/constants';
import { isDefined, isWorkEmail } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import {
  IsNull,
  QueryFailedError,
  Repository,
  type DataSource,
  type QueryRunner,
} from 'typeorm';
import { v4 } from 'uuid';

import { POSTGRESQL_ERROR_CODES } from 'src/engine/workspace-query-executor/constants/postgres-error-codes.constants';
import { USER_SIGNUP_EVENT_NAME } from 'src/engine/api/graphql/workspace-query-runner/constants/user-signup-event-name.constants';
import { type QueryFailedErrorWithCode } from 'src/engine/api/graphql/workspace-query-runner/utils/workspace-query-runner-graphql-api-exception-handler.util';
import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { USER_SIGNUP_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/user/user-signup';
import { WORKSPACE_CREATED_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/workspace/workspace-created';
import {
  type AppTokenEntity,
  AppTokenType,
} from 'src/engine/core-modules/app-token/app-token.entity';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import { BILLING_SEAT_LIMIT_REACHED_MESSAGE } from 'src/engine/core-modules/billing/constants/billing-seat-limit-reached-message.constant';
import { BillingSeatService } from 'src/engine/core-modules/billing/services/billing-seat.service';
import { BillingService } from 'src/engine/core-modules/billing/services/billing.service';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import {
  PASSWORD_REGEX,
  hashPassword,
} from 'src/engine/core-modules/auth/auth.util';
import { MAX_WORKSPACES_WITHOUT_ENTERPRISE_KEY } from 'src/engine/core-modules/auth/constants/max-workspaces-without-organization-key.constant';
import { getSignUpWithoutWorkspaceDecision } from 'src/engine/core-modules/auth/utils/get-sign-up-without-workspace-decision.util';
import { hasProvisionedSignUpDestination } from 'src/engine/core-modules/auth/utils/has-provisioned-sign-up-destination.util';
import {
  type AuthProviderWithPasswordType,
  type ExistingUserOrPartialUserWithPicture,
  type PartialUserWithPicture,
  type SignInUpBaseParams,
  type SignInUpNewUserPayload,
} from 'src/engine/core-modules/auth/types/sign-in-up.type';
import { SubdomainManagerService } from 'src/engine/core-modules/domain/subdomain-manager/services/subdomain-manager.service';
import { EnterprisePlanService } from 'src/engine/core-modules/enterprise/services/enterprise-plan.service';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { FileCorePictureService } from 'src/engine/core-modules/file/file-core-picture/services/file-core-picture.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { OnboardingService } from 'src/engine/core-modules/onboarding/onboarding.service';
import { TelemetryEventType } from 'src/engine/core-modules/telemetry/telemetry-event.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { UserService } from 'src/engine/core-modules/user/services/user.service';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceInvitationService } from 'src/engine/core-modules/workspace-invitation/services/workspace-invitation.service';
import { RefillPreCreatedWorkspacePoolJob } from 'src/engine/core-modules/workspace/jobs/refill-pre-created-workspace-pool.job';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  WorkspaceException,
  WorkspaceExceptionCode,
} from 'src/engine/core-modules/workspace/workspace.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { getDomainFromEmailOrThrow } from 'src/utils/get-domain-from-email-or-throw';

const PRE_CREATED_WORKSPACE_CLAIM_LOCK_KEY = 'pre-created-workspace-pool-claim';

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class SignInUpService {
  private readonly logger = new Logger(SignInUpService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly workspaceInvitationService: WorkspaceInvitationService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly onboardingService: OnboardingService,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly subdomainManagerService: SubdomainManagerService,
    private readonly userService: UserService,
    private readonly metricsService: MetricsService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly fileCorePictureService: FileCorePictureService,
    private readonly fileStorageService: FileStorageService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly enterprisePlanService: EnterprisePlanService,
    private readonly eventLogEmitterService: EventLogEmitterService,
    private readonly billingService: BillingService,
    private readonly billingSeatService: BillingSeatService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly cacheLockService: CacheLockService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly workspaceQueueService: MessageQueueService,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async computePartialUserFromUserPayload(
    newUserPayload: SignInUpNewUserPayload,
    authParams: AuthProviderWithPasswordType['authParams'],
  ): Promise<PartialUserWithPicture> {
    if (!newUserPayload?.email) {
      throw new AuthException(
        'Email is required',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Email is required`,
        },
      );
    }

    const partialNewUser: PartialUserWithPicture = {
      email: newUserPayload.email,
      firstName: newUserPayload.firstName ?? '',
      lastName: newUserPayload.lastName ?? '',
      picture: newUserPayload.picture ?? '',
      locale: newUserPayload.locale ?? 'en',
      isEmailVerified: newUserPayload.isEmailAlreadyVerified,
    };

    if (authParams.provider === AuthProviderEnum.Password) {
      partialNewUser.passwordHash = await this.generateHash(
        authParams.password,
      );
    }

    return partialNewUser;
  }

  async signInUp(
    params: SignInUpBaseParams &
      ExistingUserOrPartialUserWithPicture &
      AuthProviderWithPasswordType,
  ) {
    if (params.workspace && params.invitation) {
      return {
        workspace: params.workspace,
        user: await this.signInUpWithPersonalInvitation({
          invitation: params.invitation,
          userData: params.userData,
        }),
      };
    }

    if (params.workspace) {
      const updatedUser = await this.signInUpOnExistingWorkspace({
        workspace: params.workspace,
        userData: params.userData,
      });

      return { user: updatedUser, workspace: params.workspace };
    }

    return await this.signUpOnNewWorkspace(params.userData);
  }

  async generateHash(password: string) {
    const isPasswordValid = PASSWORD_REGEX.test(password);

    if (!isPasswordValid) {
      throw new AuthException(
        'Password too weak',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Password too weak`,
        },
      );
    }

    return await hashPassword(password);
  }

  private async signInUpWithPersonalInvitation(
    params: {
      invitation: AppTokenEntity;
    } & ExistingUserOrPartialUserWithPicture,
  ) {
    if (!params.invitation) {
      throw new AuthException(
        'Invitation not found',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        { userFriendlyMessage: msg`Invitation not found` },
      );
    }

    const email =
      params.userData.type === 'newUserWithPicture'
        ? params.userData.newUserWithPicture.email
        : params.userData.existingUser.email;

    if (!email) {
      throw new AuthException(
        'Email is required',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Email is required`,
        },
      );
    }

    const invitationValidation =
      await this.workspaceInvitationService.validatePersonalInvitation({
        workspacePersonalInviteToken: params.invitation.value,
        email,
      });

    if (!invitationValidation?.isValid) {
      throw new AuthException(
        'Invitation not found',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        { userFriendlyMessage: msg`Invitation not found` },
      );
    }

    const updatedUser = await this.signInUpOnExistingWorkspace({
      workspace: invitationValidation.workspace,
      userData: params.userData,
      roleId: params.invitation.context?.roleId,
    });

    if (
      params.invitation.type === AppTokenType.OnboardingInvitationToken &&
      params.userData.type === 'newUserWithPicture'
    ) {
      await this.onboardingService.creditInviteTeamReward({
        workspaceId: invitationValidation.workspace.id,
        userId: updatedUser.id,
      });
    }

    await this.workspaceInvitationService.invalidateWorkspaceInvitation(
      invitationValidation.workspace.id,
      email,
    );

    await this.userService.markEmailAsVerified(updatedUser.id);

    return updatedUser;
  }

  private async throwIfWorkspaceIsNotReadyForSignInUp(
    workspace: WorkspaceEntity,
    user: ExistingUserOrPartialUserWithPicture,
  ) {
    if (
      workspace.activationStatus === WorkspaceActivationStatus.ACTIVE ||
      workspace.activationStatus === WorkspaceActivationStatus.CREATED
    ) {
      return;
    }

    if (user.userData.type !== 'existingUser') {
      throw new AuthException(
        'Workspace is not ready to welcome new members',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`Workspace is not ready to welcome new members`,
        },
      );
    }

    const userWorkspaceExists =
      await this.userWorkspaceService.checkUserWorkspaceExists(
        user.userData.existingUser.id,
        workspace.id,
      );

    if (!userWorkspaceExists) {
      throw new AuthException(
        'Workspace is not ready to welcome new members',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
        {
          userFriendlyMessage: msg`Workspace is not ready to welcome new members`,
        },
      );
    }
  }

  async signInUpOnExistingWorkspace(
    params: {
      workspace: WorkspaceEntity;
      roleId?: string | null;
    } & ExistingUserOrPartialUserWithPicture,
  ) {
    await this.throwIfWorkspaceIsNotReadyForSignInUp(params.workspace, params);

    const isNewUser = params.userData.type === 'newUserWithPicture';

    if (isNewUser) {
      const userData = params.userData as {
        type: 'newUserWithPicture';
        newUserWithPicture: PartialUserWithPicture;
      };

      if (
        await this.billingSeatService.isWorkspaceAtSeatLimit(
          params.workspace.id,
        )
      ) {
        throw this.buildSeatLimitReachedException();
      }

      const user = await this.saveNewUser(userData.newUserWithPicture, {
        canAccessFullAdminPanel: false,
        canImpersonate: false,
      });

      await this.activateOnboardingForUser({
        user,
        workspace: params.workspace,
        shouldShowConnectAccountStep: true,
      });

      await this.addUserToWorkspaceWithinSeatLimit({
        user,
        workspace: params.workspace,
        roleId: params.roleId,
      });

      return user;
    }

    const userData = params.userData as {
      type: 'existingUser';
      existingUser: UserEntity;
    };

    const user = userData.existingUser;

    await this.addUserToWorkspaceWithinSeatLimit({
      user,
      workspace: params.workspace,
      roleId: params.roleId,
    });

    return user;
  }

  private async addUserToWorkspaceWithinSeatLimit({
    user,
    workspace,
    roleId,
  }: {
    user: UserEntity;
    workspace: WorkspaceEntity;
    roleId?: string | null;
  }) {
    try {
      await this.userWorkspaceService.addUserToWorkspaceIfUserNotInWorkspace(
        user,
        workspace,
        roleId,
      );
    } catch (error) {
      if (
        error instanceof BillingException &&
        error.code === BillingExceptionCode.BILLING_SEAT_LIMIT_REACHED
      ) {
        throw this.buildSeatLimitReachedException();
      }

      throw error;
    }
  }

  private buildSeatLimitReachedException() {
    return new AuthException(
      'This workspace has used all its seats. Contact your workspace admin to add more.',
      AuthExceptionCode.FORBIDDEN_EXCEPTION,
      {
        userFriendlyMessage: BILLING_SEAT_LIMIT_REACHED_MESSAGE,
      },
    );
  }

  private async activateOnboardingForUser(
    {
      user,
      workspace,
      shouldShowConnectAccountStep,
    }: {
      user: Pick<UserEntity, 'id' | 'firstName' | 'lastName'>;
      workspace: WorkspaceEntity;
      shouldShowConnectAccountStep: boolean;
    },
    queryRunner?: QueryRunner,
  ) {
    if (shouldShowConnectAccountStep) {
      await this.onboardingService.setOnboardingConnectAccountPending(
        {
          userId: user.id,
          workspaceId: workspace.id,
          value: true,
        },
        queryRunner,
      );
    }

    await this.onboardingService.setOnboardingCreateProfilePending(
      {
        userId: user.id,
        workspaceId: workspace.id,
        value: true,
      },
      queryRunner,
    );
  }

  private async saveNewUser(
    newUserWithPicture: PartialUserWithPicture,
    {
      canImpersonate,
      canAccessFullAdminPanel,
    }: {
      canImpersonate: boolean;
      canAccessFullAdminPanel: boolean;
    },
    queryRunner?: QueryRunner,
  ) {
    const userCreated = this.userRepository.create({
      ...newUserWithPicture,
      canImpersonate,
      canAccessFullAdminPanel,
    });

    const savedUser = queryRunner
      ? await queryRunner.manager.save(UserEntity, userCreated)
      : await this.userRepository.save(userCreated);

    this.workspaceEventEmitter.emitCustomBatchEvent<TelemetryEventType>(
      USER_SIGNUP_EVENT_NAME,
      [
        {
          workspaceId: savedUser.currentWorkspace?.id,
          userWorkspaceId: savedUser.currentUserWorkspace?.id,
          userId: savedUser.id,
          userEmail: newUserWithPicture.email,
          userFirstName: newUserWithPicture.firstName,
          userLastName: newUserWithPicture.lastName,
          locale: newUserWithPicture.locale,
          serverUrl: this.twentyConfigService.get('SERVER_URL'),
          serverId: this.twentyConfigService.get('SERVER_ID'),
        },
      ],
      undefined,
    );

    void this.eventLogEmitterService
      .createContext({
        workspaceId: savedUser.currentWorkspace?.id,
        userId: savedUser.id,
      })
      .insertWorkspaceEvent(USER_SIGNUP_EVENT, {});

    void this.metricsService.incrementCounterForEvent({
      key: MetricsKeys.SignUpSuccess,
      shouldStoreInCache: false,
    });

    return savedUser;
  }

  private async isSignUpEnabled(): Promise<boolean> {
    const workspaceCount = await this.workspaceRepository.count();

    return (
      this.twentyConfigService.get('IS_MULTIWORKSPACE_ENABLED') ||
      workspaceCount === 0
    );
  }

  private async assertSignUpEnabled(): Promise<void> {
    if (!(await this.isSignUpEnabled())) {
      throw new AuthException(
        'New workspace setup is disabled',
        AuthExceptionCode.SIGNUP_DISABLED,
        { userFriendlyMessage: msg`New workspace setup is disabled` },
      );
    }
  }

  // Enforced at sign-up so a restricted instance stops accumulating users who can never reach a workspace
  private async assertSignUpWithoutWorkspaceAllowed(
    email: string,
  ): Promise<void> {
    const decision = getSignUpWithoutWorkspaceDecision({
      isMultiWorkspaceEnabled: this.twentyConfigService.get(
        'IS_MULTIWORKSPACE_ENABLED',
      ),
      isWorkspaceCreationLimitedToServerAdmins: this.twentyConfigService.get(
        'IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS',
      ),
      workspaceCount: await this.workspaceRepository.count(),
    });

    if (decision === 'allowed') {
      return;
    }

    if (
      decision === 'requiresDestination' &&
      (await this.hasProvisionedDestination(email))
    ) {
      return;
    }

    throw new AuthException(
      'New workspace setup is disabled',
      AuthExceptionCode.SIGNUP_DISABLED,
      { userFriendlyMessage: msg`New workspace setup is disabled` },
    );
  }

  private async hasProvisionedDestination(email: string): Promise<boolean> {
    // Read directly: the sign-in picker hides HIDDEN workspaces, which is only a listing rule
    const invitations =
      await this.workspaceInvitationService.findInvitationsByEmail(email);

    if (hasProvisionedSignUpDestination(invitations)) {
      return true;
    }

    const { availableWorkspacesForSignUp } =
      await this.userWorkspaceService.findAvailableWorkspacesByEmail(email);

    return hasProvisionedSignUpDestination(availableWorkspacesForSignUp);
  }

  private async hasServerAdmin(): Promise<boolean> {
    const adminCount = await this.userRepository.count({
      where: { canAccessFullAdminPanel: true },
    });

    return adminCount > 0;
  }

  private async assertWorkspaceCreationAllowed(
    userData: ExistingUserOrPartialUserWithPicture['userData'],
  ): Promise<void> {
    await this.assertSignUpEnabled();

    // unclaimed pool workspaces have no user yet, so they must not use up the quota they are meant to serve
    const workspaceCount = await this.workspaceRepository
      .createQueryBuilder('workspace')
      .where(
        `NOT (workspace."activationStatus" IN (:...poolStatuses)
          AND NOT EXISTS (SELECT 1 FROM core."userWorkspace" "userWorkspace" WHERE "userWorkspace"."workspaceId" = workspace.id))`,
        {
          poolStatuses: [
            WorkspaceActivationStatus.PRE_CREATED,
            WorkspaceActivationStatus.ONGOING_CREATION,
          ],
        },
      )
      .getCount();

    if (workspaceCount === 0) {
      return;
    }

    await this.assertWorkspaceCountWithinLimit(workspaceCount);

    if (
      !this.twentyConfigService.get(
        'IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS',
      )
    ) {
      return;
    }

    const isExistingAdmin =
      userData.type === 'existingUser' &&
      userData.existingUser.canAccessFullAdminPanel;

    if (isExistingAdmin) {
      return;
    }

    throw new AuthException(
      'Workspace creation is restricted to admins',
      AuthExceptionCode.FORBIDDEN_EXCEPTION,
      {
        userFriendlyMessage: msg`Workspace creation is restricted to admins`,
      },
    );
  }

  private async assertWorkspaceCountWithinLimit(
    workspaceCount: number,
  ): Promise<void> {
    if (this.enterprisePlanService.isValid()) {
      return;
    }

    if (workspaceCount < MAX_WORKSPACES_WITHOUT_ENTERPRISE_KEY) {
      return;
    }

    throw new AuthException(
      `Cannot create more than ${MAX_WORKSPACES_WITHOUT_ENTERPRISE_KEY} workspaces without a valid enterprise key`,
      AuthExceptionCode.FORBIDDEN_EXCEPTION,
      {
        userFriendlyMessage: msg`Workspace limit reached. A valid Organization key is required to create more workspaces.`,
      },
    );
  }

  private async deleteInferredWorkspaceLogo({
    fileId,
    workspaceId,
  }: {
    fileId: string;
    workspaceId: string;
  }): Promise<void> {
    try {
      await this.fileCorePictureService.deleteCorePicture({
        fileId,
        workspaceId,
      });
    } catch (error) {
      this.logger.error(
        `Failed to clean up inferred logo for workspace ${workspaceId}`,
        error,
      );
      this.exceptionHandlerService.captureExceptions([error], {
        workspace: { id: workspaceId },
        additionalData: { source: 'inferred-workspace-logo-cleanup' },
      });
    }
  }

  private async uploadInferredWorkspaceLogo({
    email,
    workspaceId,
    applicationUniversalIdentifier,
  }: {
    email: string;
    workspaceId: string;
    applicationUniversalIdentifier: string;
  }): Promise<string | undefined> {
    let uploadedLogoFileId: string | undefined;

    try {
      const logoUrl = `${TWENTY_ICONS_BASE_URL}/${getDomainFromEmailOrThrow(email)}`;
      const logoFile =
        await this.fileCorePictureService.uploadWorkspaceLogoFromUrl({
          imageUrl: logoUrl,
          workspaceId,
          applicationUniversalIdentifier,
        });

      if (!isDefined(logoFile)) {
        return;
      }

      uploadedLogoFileId = logoFile.id;

      const updateResult = await this.workspaceRepository.update(
        { id: workspaceId, logoFileId: IsNull() },
        { logoFileId: logoFile.id },
      );

      if ((updateResult.affected ?? 0) === 0) {
        await this.deleteInferredWorkspaceLogo({
          fileId: logoFile.id,
          workspaceId,
        });

        return;
      }

      return logoFile.id;
    } catch (error) {
      this.logger.error(
        `Failed to upload inferred logo for workspace ${workspaceId}`,
        error,
      );
      this.exceptionHandlerService.captureExceptions([error], {
        workspace: { id: workspaceId },
        additionalData: { source: 'inferred-workspace-logo' },
      });

      if (isDefined(uploadedLogoFileId)) {
        await this.deleteInferredWorkspaceLogo({
          fileId: uploadedLogoFileId,
          workspaceId,
        });
      }

      return;
    }
  }

  async signUpOnNewWorkspace(
    userData: ExistingUserOrPartialUserWithPicture['userData'],
    options?: {
      displayName?: string;
      subdomain?: string;
      affiliatePartnerName?: string;
    },
  ) {
    const email =
      userData.type === 'newUserWithPicture'
        ? userData.newUserWithPicture.email
        : userData.existingUser.email;

    if (!email) {
      throw new AuthException(
        'Email is required',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Email is required`,
        },
      );
    }

    await this.assertWorkspaceCreationAllowed(userData);

    const displayName = options?.displayName?.trim();

    if (!displayName) {
      throw new AuthException(
        'Workspace name is required',
        AuthExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Workspace name is required`,
        },
      );
    }

    const requestedSubdomain = options?.subdomain;

    if (isDefined(requestedSubdomain)) {
      await this.subdomainManagerService.validateSubdomainOrThrow(
        requestedSubdomain,
      );
    }

    const shouldGrantServerAdmin = !(await this.hasServerAdmin());

    const isWorkEmailFound = isWorkEmail(email);

    let workspaceId = v4();
    const workspaceCustomApplicationId = v4();

    try {
      const subdomain = isDefined(requestedSubdomain)
        ? requestedSubdomain
        : await this.subdomainManagerService.generateSubdomain(
            isWorkEmailFound ? { userEmail: email } : {},
          );

      const preCreatedWorkspace = await this.claimPreCreatedWorkspace({
        subdomain,
        displayName,
      });

      const { user, workspace, customApplicationUniversalIdentifier } =
        await this.dataSource
          .transaction(async (entityManager) => {
            const queryRunner = entityManager.queryRunner as QueryRunner;

            const workspace =
              preCreatedWorkspace ??
              (await queryRunner.manager.save(
                WorkspaceEntity,
                this.workspaceRepository.create({
                  id: workspaceId,
                  subdomain,
                  workspaceCustomApplicationId,
                  displayName,
                  inviteHash: v4(),
                  activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
                }),
              ));

            workspaceId = workspace.id;

            const customApplication = isDefined(preCreatedWorkspace)
              ? await queryRunner.manager.findOneByOrFail(ApplicationEntity, {
                  id: preCreatedWorkspace.workspaceCustomApplicationId,
                })
              : await this.applicationService.createWorkspaceCustomApplication(
                  {
                    workspaceId,
                    applicationId: workspaceCustomApplicationId,
                  },
                  queryRunner,
                );

            const isExistingUser = userData.type === 'existingUser';
            const user = isExistingUser
              ? userData.existingUser
              : await this.saveNewUser(
                  userData.newUserWithPicture,
                  {
                    canImpersonate: shouldGrantServerAdmin,
                    canAccessFullAdminPanel: shouldGrantServerAdmin,
                  },
                  queryRunner,
                );

            await this.userWorkspaceService.create(
              {
                userId: user.id,
                workspaceId: workspace.id,
                isExistingUser,
                pictureUrl: isExistingUser
                  ? undefined
                  : userData.newUserWithPicture.picture,
                applicationUniversalIdentifier:
                  customApplication.universalIdentifier,
                locale: user.locale,
              },
              queryRunner,
            );

            await this.activateOnboardingForUser(
              {
                user,
                workspace,
                shouldShowConnectAccountStep: true,
              },
              queryRunner,
            );

            await this.onboardingService.setOnboardingInviteTeamPending(
              {
                workspaceId: workspace.id,
                value: true,
              },
              queryRunner,
            );

            return {
              user,
              workspace,
              customApplicationUniversalIdentifier:
                customApplication.universalIdentifier,
            };
          })
          .catch(async (error) => {
            if (isDefined(preCreatedWorkspace)) {
              await this.releasePreCreatedWorkspace(preCreatedWorkspace.id);
            }

            throw error;
          });

      if (isWorkEmailFound) {
        const inferredLogoFileId = await this.uploadInferredWorkspaceLogo({
          email,
          workspaceId,
          applicationUniversalIdentifier: customApplicationUniversalIdentifier,
        });

        if (isDefined(inferredLogoFileId)) {
          workspace.logoFileId = inferredLogoFileId;
        }
      }

      void this.eventLogEmitterService
        .createContext({ workspaceId })
        .insertWorkspaceEvent(WORKSPACE_CREATED_EVENT, {});

      if (this.billingService.isBillingEnabled()) {
        await this.billingService.ensureBillingCustomer({
          userEmail: email,
          workspaceId: workspace.id,
          workspaceDisplayName: workspace.displayName,
          affiliatePartnerName: options?.affiliatePartnerName,
        });
      }

      await this.coreEntityCacheService.invalidate(
        'workspaceEntity',
        workspace.id,
      );

      await this.enqueuePreCreatedWorkspacePoolRefill();

      return { user, workspace };
    } catch (error) {
      await this.fileStorageService.invalidateStorageStock({
        workspaceId,
        applicationId: workspaceCustomApplicationId,
      });

      const isSubdomainConflict =
        error instanceof QueryFailedError &&
        (error as QueryFailedErrorWithCode).code ===
          POSTGRESQL_ERROR_CODES.UNIQUE_VIOLATION;

      if (isDefined(requestedSubdomain) && isSubdomainConflict) {
        throw new WorkspaceException(
          'Subdomain already taken',
          WorkspaceExceptionCode.SUBDOMAIN_ALREADY_TAKEN,
        );
      }

      throw error;
    } finally {
      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    }
  }

  private async claimPreCreatedWorkspace({
    subdomain,
    displayName,
  }: {
    subdomain: string;
    displayName: string;
  }): Promise<WorkspaceEntity | null> {
    if (this.twentyConfigService.get('PRE_CREATED_WORKSPACE_POOL_SIZE') === 0) {
      return null;
    }

    return this.cacheLockService.withLock(async () => {
      const preCreatedWorkspace = await this.workspaceRepository.findOne({
        where: { activationStatus: WorkspaceActivationStatus.PRE_CREATED },
        order: { createdAt: 'ASC' },
      });

      if (!isDefined(preCreatedWorkspace)) {
        return null;
      }

      await this.workspaceRepository.update(preCreatedWorkspace.id, {
        activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
        subdomain,
        displayName,
        createdAt: new Date(),
      });

      return this.workspaceRepository.findOneByOrFail({
        id: preCreatedWorkspace.id,
      });
    }, PRE_CREATED_WORKSPACE_CLAIM_LOCK_KEY);
  }

  private async releasePreCreatedWorkspace(workspaceId: string): Promise<void> {
    try {
      await this.workspaceRepository.update(
        {
          id: workspaceId,
          activationStatus: WorkspaceActivationStatus.PENDING_CREATION,
        },
        {
          activationStatus: WorkspaceActivationStatus.PRE_CREATED,
          subdomain: await this.subdomainManagerService.generateSubdomain({}),
        },
      );
    } catch (error) {
      this.exceptionHandlerService.captureExceptions([error as Error]);
    }
  }

  private async enqueuePreCreatedWorkspacePoolRefill(): Promise<void> {
    if (this.twentyConfigService.get('PRE_CREATED_WORKSPACE_POOL_SIZE') === 0) {
      return;
    }

    try {
      await this.workspaceQueueService.add(
        RefillPreCreatedWorkspacePoolJob.name,
        {},
        {
          isSystemJob: true,
          deduplication: {
            id: RefillPreCreatedWorkspacePoolJob.name,
            keepLastIfActive: true,
          },
        },
      );
    } catch (error) {
      this.exceptionHandlerService.captureExceptions([error as Error]);
    }
  }

  async signUpWithoutWorkspace(
    newUserParams: SignInUpNewUserPayload,
    authParams: AuthProviderWithPasswordType['authParams'],
  ) {
    const userExists = await this.userService.findUserByEmail(
      newUserParams.email,
    );

    if (userExists) {
      throw new AuthException(
        'User already exists',
        AuthExceptionCode.USER_ALREADY_EXISTS,
        { userFriendlyMessage: msg`User already exists` },
      );
    }

    await this.assertSignUpWithoutWorkspaceAllowed(newUserParams.email);

    const shouldGrantServerAdmin = !(await this.hasServerAdmin());

    return this.saveNewUser(
      await this.computePartialUserFromUserPayload(newUserParams, authParams),
      {
        canImpersonate: shouldGrantServerAdmin,
        canAccessFullAdminPanel: shouldGrantServerAdmin,
      },
    );
  }
}
