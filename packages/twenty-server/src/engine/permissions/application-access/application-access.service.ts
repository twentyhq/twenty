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
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';
import { isGrantedToCaller } from 'src/engine/permissions/role/utils/is-granted-to-caller.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class ApplicationAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly applicationGrantRoleLookupService: ApplicationGrantRoleLookupService,
  ) {}

  async findUnauthorizedApplicationIds({
    authContext,
    applicationIds,
  }: {
    authContext: WorkspaceAuthContext;
    applicationIds: string[];
  }): Promise<Set<string>> {
    return this.findUnauthorizedApplicationIdsForCaller({
      workspaceId: authContext.workspace.id,
      callerRoleAccesses:
        await this.principalPermissionsReadService.resolveCallerRoleAccesses({
          authContext,
        }),
      applicationIds,
    });
  }

  async assertApplicationsAreAuthorizedOrThrow({
    authContext,
    applicationIds,
  }: {
    authContext: WorkspaceAuthContext;
    applicationIds: string[];
  }): Promise<void> {
    const [unauthorizedApplicationId] =
      await this.findUnauthorizedApplicationIds({
        authContext,
        applicationIds,
      });

    if (!isDefined(unauthorizedApplicationId)) {
      return;
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatApplicationMaps'],
      );
    const application = flatApplicationMaps.byId[unauthorizedApplicationId];

    if (!isDefined(application)) {
      throw new ApplicationException(
        `Application ${unauthorizedApplicationId} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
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

  // What the workspace's screens hide from a member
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

    return [
      ...(await this.findUnauthorizedApplicationIdsForCaller({
        workspaceId,
        callerRoleAccesses:
          await this.principalPermissionsReadService.resolveUserWorkspaceCallerRoleAccesses(
            { workspaceId, userWorkspaceId },
          ),
        applicationIds: Object.values(flatApplicationMaps.byId)
          .filter(isDefined)
          .filter(({ deletedAt }) => !isDefined(deletedAt))
          .map(({ id }) => id),
      })),
    ];
  }

  private async findUnauthorizedApplicationIdsForCaller({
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
          return true;
        }

        const applicationKind = getApplicationKind({
          applicationUniversalIdentifier: application.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
        });

        return !isGrantedToCaller({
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
