import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import {
  getApplicationKind,
  isApplicationAuthorizedByRoleAccess,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';
import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { findActiveApplicationIds } from 'src/engine/core-modules/application/utils/find-active-application-ids.util';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { getCallingApplicationScope } from 'src/engine/core-modules/application/utils/get-calling-application-scope.util';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ReachableApplications } from 'src/engine/permissions/application-access/types/reachable-applications.type';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';
import { isGrantedToCaller } from 'src/engine/permissions/role/utils/is-granted-to-caller.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ApplicationCaller = {
  authContext: WorkspaceAuthContext;
  // the application token the caller acts through, which may differ from the auth context's in an agent run
  callingApplication: ApplicationCallerOperation['callingApplication'];
  operation: ApplicationCallerOperation['operation'];
};

// The applications a caller can use: its application token's scope, narrowed to the applications its roles authorize
@Injectable()
export class ApplicationAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly applicationGrantRoleLookupService: ApplicationGrantRoleLookupService,
  ) {}

  async resolveReachableApplications({
    authContext,
    callingApplication,
    operation,
  }: ApplicationCaller): Promise<ReachableApplications> {
    const workspaceId = authContext.workspace.id;
    const callingApplicationScope = getCallingApplicationScope({
      callingApplication,
      operation,
      workspaceCustomApplicationId:
        authContext.workspace.workspaceCustomApplicationId,
    });
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    const scopedApplicationIds =
      callingApplicationScope.type === 'own'
        ? [callingApplicationScope.applicationId]
        : findActiveApplicationIds(flatApplicationMaps);
    const authorizedApplicationIds = await this.findAuthorizedApplicationIds({
      workspaceId,
      callerRoleAccesses:
        await this.principalPermissionsReadService.resolveCallerRoleAccesses({
          authContext,
        }),
      applicationIds: scopedApplicationIds,
    });

    if (
      callingApplicationScope.type === 'all' &&
      authorizedApplicationIds.size === scopedApplicationIds.length
    ) {
      return { type: 'all' };
    }

    return { type: 'some', applicationIds: authorizedApplicationIds };
  }

  async assertApplicationsAreReachableOrThrow({
    applicationIds,
    ...caller
  }: ApplicationCaller & { applicationIds: string[] }): Promise<void> {
    const reachableApplications =
      await this.resolveReachableApplications(caller);
    const unreachableApplicationId = applicationIds.find(
      (applicationId) =>
        !isApplicationReachable({ reachableApplications, applicationId }),
    );

    if (!isDefined(unreachableApplicationId)) {
      return;
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        caller.authContext.workspace.id,
        ['flatApplicationMaps'],
      );
    const application = flatApplicationMaps.byId[unreachableApplicationId];

    if (!isDefined(application)) {
      throw new ApplicationException(
        `Application ${unreachableApplicationId} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    if (
      isDefined(caller.callingApplication) &&
      !isApplicationInCallingApplicationScope({
        callingApplication: caller.callingApplication,
        operation: caller.operation,
        workspaceCustomApplicationId:
          caller.authContext.workspace.workspaceCustomApplicationId,
        applicationId: unreachableApplicationId,
      })
    ) {
      const callingApplicationName =
        flatApplicationMaps.byId[caller.callingApplication.id]?.name ??
        caller.callingApplication.universalIdentifier;

      throw new PermissionsException(
        `${callingApplicationName} cannot use the application ${application.name}`,
        PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED,
        {
          userFriendlyMessage: msg`${callingApplicationName} cannot use the ${application.name} app.`,
        },
      );
    }

    throw new PermissionsException(
      `The caller's role does not authorize the application ${application.name}`,
      PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED,
      {
        userFriendlyMessage: msg`Your role does not give access to the ${application.name} app.`,
      },
    );
  }

  // Lists the server does not filter, such as command menu items, are hidden by the workspace's screens
  async findUnauthorizedApplicationIdsForUserWorkspace({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<string[]> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    const activeApplicationIds = findActiveApplicationIds(flatApplicationMaps);
    const authorizedApplicationIds = await this.findAuthorizedApplicationIds({
      workspaceId,
      callerRoleAccesses:
        await this.principalPermissionsReadService.resolveUserWorkspaceCallerRoleAccesses(
          { workspaceId, userWorkspaceId },
        ),
      applicationIds: activeApplicationIds,
    });

    return activeApplicationIds.filter(
      (applicationId) => !authorizedApplicationIds.has(applicationId),
    );
  }

  private async findAuthorizedApplicationIds({
    workspaceId,
    callerRoleAccesses,
    applicationIds,
  }: {
    workspaceId: string;
    callerRoleAccesses: CallerRoleAccesses;
    applicationIds: string[];
  }): Promise<Set<string>> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    const workspaceCustomApplicationUniversalIdentifier =
      flatApplicationMaps.byId[
        await this.applicationGrantRoleLookupService.findWorkspaceCustomApplicationIdOrThrow(
          workspaceId,
        )
      ]?.universalIdentifier;

    return new Set(
      applicationIds.filter((applicationId) => {
        const application = findActiveFlatApplicationById(
          flatApplicationMaps,
          applicationId,
        );

        if (!isDefined(application)) {
          return false;
        }

        const applicationKind = getApplicationKind({
          applicationUniversalIdentifier: application.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
        });

        return isGrantedToCaller({
          callerRoleAccesses,
          isGrantedByRoleAccess: (roleAccess) =>
            isApplicationAuthorizedByRoleAccess({
              roleAccess,
              applicationUniversalIdentifier: application.universalIdentifier,
              applicationKind,
            }),
          applicationId,
        });
      }),
    );
  }
}
