import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { IsNull, type SelectQueryBuilder } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { DECLINED_INSTALL_REQUEST_COOLDOWN_MS } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/constants/declined-install-request-cooldown-ms.constant';
import { MAX_PENDING_INSTALL_REQUESTS_PER_MEMBER } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/constants/max-pending-install-requests-per-member.constant';
import { OAuthClientInstallRequestStatus } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/enums/oauth-client-install-request-status.enum';
import { OAuthClientInstallRequestEntity } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install-request.entity';
import { OAuthClientRegistrationResolverService } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/oauth-client-registration-resolver.service';
import { type ResolvedOAuthClient } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/resolved-oauth-client.type';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { findOAuthClientLogoPath } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-oauth-client-logo-path.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

type WorkspaceMemberIds = {
  workspaceId: string;
  userWorkspaceId: string;
};

@Injectable()
export class OAuthClientInstallService {
  constructor(
    @InjectWorkspaceScopedRepository(OAuthClientInstallRequestEntity)
    private readonly installRequestRepository: WorkspaceScopedRepository<OAuthClientInstallRequestEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    private readonly applicationService: ApplicationService,
    private readonly applicationGrantRoleService: ApplicationGrantRoleService,
    private readonly oAuthClientRegistrationResolverService: OAuthClientRegistrationResolverService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  // A client without a registration is only described by its metadata document, so it cannot be installed yet
  async isInstalledOrInstallableByMember({
    applicationRegistration,
    workspaceId,
    userWorkspaceId,
  }: WorkspaceMemberIds & {
    applicationRegistration: ApplicationRegistrationEntity | null;
  }): Promise<boolean> {
    if (
      isDefined(applicationRegistration) &&
      isDefined(
        await this.findApplication({ applicationRegistration, workspaceId }),
      )
    ) {
      return true;
    }

    return this.canMemberInstall({
      applicationRegistration,
      workspaceId,
      userWorkspaceId,
    });
  }

  async findOrInstallApplication({
    applicationRegistration,
    workspaceId,
    userWorkspaceId,
  }: WorkspaceMemberIds & {
    applicationRegistration: ApplicationRegistrationEntity;
  }): Promise<ApplicationEntity | null> {
    if (
      !(await this.isInstalledOrInstallableByMember({
        applicationRegistration,
        workspaceId,
        userWorkspaceId,
      }))
    ) {
      return null;
    }

    return this.installApplication({ applicationRegistration, workspaceId });
  }

  async getRequestStatus({
    clientId,
    requestIp,
    ...member
  }: WorkspaceMemberIds & {
    clientId: string;
    requestIp: string | undefined;
  }): Promise<OAuthClientInstallRequestStatus> {
    return this.computeRequestStatus({
      resolvedClient: await this.resolveClientOrThrow({ clientId, requestIp }),
      ...member,
    });
  }

  async requestInstall({
    clientId,
    requestIp,
    workspaceId,
    userWorkspaceId,
  }: WorkspaceMemberIds & {
    clientId: string;
    requestIp: string | undefined;
  }): Promise<OAuthClientInstallRequestStatus> {
    const resolvedClient = await this.resolveClientOrThrow({
      clientId,
      requestIp,
    });

    // Parallel requests would each see room under the limit
    return this.cacheLockService.withLock(
      () =>
        this.createRequestIfAllowed({
          resolvedClient,
          clientId,
          workspaceId,
          userWorkspaceId,
        }),
      `oauth-client-install-request:${userWorkspaceId}`,
    );
  }

  async findPendingRequests(
    workspaceId: string,
  ): Promise<OAuthClientInstallRequestEntity[]> {
    return this.buildPendingRequestsQuery(workspaceId)
      .orderBy('installRequest.createdAt', 'ASC')
      .getMany();
  }

  async acceptRequestOrThrow({
    requestId,
    workspaceId,
  }: {
    requestId: string;
    workspaceId: string;
  }): Promise<void> {
    const installRequest = await this.buildPendingRequestsQuery(workspaceId)
      .andWhere('installRequest.id = :requestId', { requestId })
      .getOne();

    if (!isDefined(installRequest)) {
      throw this.buildRequestNotFoundException(requestId);
    }

    await this.installApplication({
      applicationRegistration: installRequest.applicationRegistration,
      workspaceId,
    });
  }

  async declineRequestOrThrow({
    requestId,
    workspaceId,
  }: {
    requestId: string;
    workspaceId: string;
  }): Promise<void> {
    const { affected } = await this.installRequestRepository.update(
      workspaceId,
      { id: requestId, declinedAt: IsNull() },
      { declinedAt: new Date() },
    );

    if (affected !== 1) {
      throw this.buildRequestNotFoundException(requestId);
    }
  }

  private async createRequestIfAllowed({
    resolvedClient,
    clientId,
    workspaceId,
    userWorkspaceId,
  }: WorkspaceMemberIds & {
    resolvedClient: ResolvedOAuthClient;
    clientId: string;
  }): Promise<OAuthClientInstallRequestStatus> {
    const status = await this.computeRequestStatus({
      resolvedClient,
      workspaceId,
      userWorkspaceId,
    });

    if (status !== OAuthClientInstallRequestStatus.CAN_REQUEST) {
      return status;
    }

    const pendingRequestCount = await this.buildPendingRequestsQuery(
      workspaceId,
    )
      .andWhere('installRequest.userWorkspaceId = :userWorkspaceId', {
        userWorkspaceId,
      })
      .getCount();

    if (pendingRequestCount >= MAX_PENDING_INSTALL_REQUESTS_PER_MEMBER) {
      throw new ApplicationException(
        `Member ${userWorkspaceId} already has ${pendingRequestCount} pending install requests`,
        ApplicationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`You have too many pending requests. Ask an admin to review them first.`,
        },
      );
    }

    if (resolvedClient.kind === 'clientIdMetadataDocument') {
      await this.oAuthClientRegistrationResolverService.registerClientIdMetadataDocumentClient(
        resolvedClient,
      );
    }

    const applicationRegistration =
      resolvedClient.registration ??
      (await this.oAuthClientRegistrationResolverService.findRegistrationByOAuthClientId(
        clientId,
      ));

    if (!isDefined(applicationRegistration)) {
      throw this.buildClientNotFoundException(clientId);
    }

    await this.installRequestRepository.upsert(
      workspaceId,
      {
        applicationRegistrationId: applicationRegistration.id,
        userWorkspaceId,
        declinedAt: null,
      },
      ['applicationRegistrationId', 'userWorkspaceId'],
    );

    return OAuthClientInstallRequestStatus.PENDING;
  }

  private async canMemberInstall({
    applicationRegistration,
    workspaceId,
    userWorkspaceId,
  }: WorkspaceMemberIds & {
    applicationRegistration: ApplicationRegistrationEntity | null;
  }): Promise<boolean> {
    if (
      isDefined(applicationRegistration) &&
      !isOAuthOnlyApplication(applicationRegistration)
    ) {
      return false;
    }

    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    return (
      workspace?.isOAuthClientInstallRestricted !== true ||
      (await this.settingPermissionsService.userWorkspaceHasPermissionFlag({
        workspaceId,
        userWorkspaceId,
        permissionFlag: PermissionFlagType.APPLICATIONS,
      }))
    );
  }

  private async computeRequestStatus({
    resolvedClient: { registration },
    workspaceId,
    userWorkspaceId,
  }: WorkspaceMemberIds & {
    resolvedClient: Pick<ResolvedOAuthClient, 'registration'>;
  }): Promise<OAuthClientInstallRequestStatus> {
    if (
      (isDefined(registration) && !isOAuthOnlyApplication(registration)) ||
      (await this.isInstalledOrInstallableByMember({
        applicationRegistration: registration,
        workspaceId,
        userWorkspaceId,
      }))
    ) {
      return OAuthClientInstallRequestStatus.NOT_NEEDED;
    }

    const installRequest = isDefined(registration)
      ? await this.installRequestRepository.findOne(workspaceId, {
          where: {
            applicationRegistrationId: registration.id,
            userWorkspaceId,
          },
        })
      : null;

    if (!isDefined(installRequest)) {
      return OAuthClientInstallRequestStatus.CAN_REQUEST;
    }

    if (!isDefined(installRequest.declinedAt)) {
      return OAuthClientInstallRequestStatus.PENDING;
    }

    return Date.now() - installRequest.declinedAt.getTime() <
      DECLINED_INSTALL_REQUEST_COOLDOWN_MS
      ? OAuthClientInstallRequestStatus.DECLINED
      : OAuthClientInstallRequestStatus.CAN_REQUEST;
  }

  private async installApplication({
    applicationRegistration,
    workspaceId,
  }: {
    applicationRegistration: ApplicationRegistrationEntity;
    workspaceId: string;
  }): Promise<ApplicationEntity> {
    const application = await this.createOrUpdateApplication({
      applicationRegistration,
      workspaceId,
    });

    if (isOAuthOnlyApplication(application)) {
      // Also repairs a role a previous install could not create
      await this.applicationGrantRoleService.createOAuthClientGrantRoleIfMissing(
        { workspaceId, applicationId: application.id },
      );
    }

    await this.installRequestRepository.delete(workspaceId, {
      applicationRegistrationId: applicationRegistration.id,
    });

    return application;
  }

  private async createOrUpdateApplication({
    applicationRegistration,
    workspaceId,
  }: {
    applicationRegistration: ApplicationRegistrationEntity;
    workspaceId: string;
  }): Promise<ApplicationEntity> {
    const existingApplication = await this.findApplication({
      applicationRegistration,
      workspaceId,
    });
    const logo = findOAuthClientLogoPath(applicationRegistration);

    if (!isDefined(existingApplication)) {
      return this.applicationService.create({
        logo,
        universalIdentifier: applicationRegistration.universalIdentifier,
        name: applicationRegistration.name,
        description: `OAuth application registered as "${applicationRegistration.name}"`,
        version: applicationRegistration.latestAvailableVersion ?? '1.0.0',
        sourcePath: 'oauth-install',
        sourceType: applicationRegistration.sourceType,
        applicationRegistrationId: applicationRegistration.id,
        workspaceId,
      });
    }

    if (
      existingApplication.logo === logo ||
      !isOAuthOnlyApplication(applicationRegistration) ||
      !isOAuthOnlyApplication(existingApplication)
    ) {
      return existingApplication;
    }

    // A client known by a metadata document can move to other redirect hosts, which must not keep the former logo
    return this.applicationService.update(existingApplication.id, {
      workspaceId,
      logo,
    });
  }

  private async findApplication({
    applicationRegistration,
    workspaceId,
  }: {
    applicationRegistration: ApplicationRegistrationEntity;
    workspaceId: string;
  }): Promise<ApplicationEntity | null> {
    // A workspace may hold an older application of the same client beside the one with its identity
    const registrationApplications = await this.applicationRepository.find(
      workspaceId,
      { where: { applicationRegistrationId: applicationRegistration.id } },
    );

    return (
      registrationApplications.find(
        ({ universalIdentifier }) =>
          universalIdentifier === applicationRegistration.universalIdentifier,
      ) ??
      registrationApplications[0] ??
      null
    );
  }

  // Inner joins drop requests of removed members and of deleted registrations
  private buildPendingRequestsQuery(
    workspaceId: string,
  ): SelectQueryBuilder<OAuthClientInstallRequestEntity> {
    return this.installRequestRepository
      .createScopedQueryBuilder(workspaceId, 'installRequest')
      .innerJoinAndSelect(
        'installRequest.applicationRegistration',
        'applicationRegistration',
      )
      .innerJoinAndSelect('installRequest.userWorkspace', 'userWorkspace')
      .andWhere('installRequest.declinedAt IS NULL');
  }

  private async resolveClientOrThrow({
    clientId,
    requestIp,
  }: {
    clientId: string;
    requestIp: string | undefined;
  }): Promise<ResolvedOAuthClient> {
    await this.oAuthClientRegistrationResolverService.throttleClientIdMetadataDocumentFetchOrThrow(
      { clientId, requestIp },
    );

    const resolvedClient =
      await this.oAuthClientRegistrationResolverService.resolveClient(clientId);

    if (!isDefined(resolvedClient)) {
      throw this.buildClientNotFoundException(clientId);
    }

    return resolvedClient;
  }

  private buildClientNotFoundException(clientId: string): ApplicationException {
    return new ApplicationException(
      `Client not found for '${clientId}'`,
      ApplicationExceptionCode.APPLICATION_NOT_FOUND,
    );
  }

  private buildRequestNotFoundException(
    requestId: string,
  ): ApplicationException {
    return new ApplicationException(
      `Pending install request ${requestId} not found`,
      ApplicationExceptionCode.ENTITY_NOT_FOUND,
      {
        userFriendlyMessage: msg`This request was already handled.`,
      },
    );
  }
}
