import { Injectable } from '@nestjs/common';

import { PermissionFlagType } from 'twenty-shared/constants';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { canEventStartTrigger } from 'src/engine/metadata-modules/event-metadata/utils/can-event-start-trigger.util';
import { isStandardTriggerEvent } from 'src/engine/metadata-modules/event-metadata/utils/is-standard-trigger-event.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

// Twenty's own events carry what the security logs show, so following them takes the same permission
@Injectable()
export class StandardEventAccessService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  async canFollowStandardEvents(
    authContext: WorkspaceAuthContext | undefined,
  ): Promise<boolean> {
    return this.settingPermissionsService.hasPermissionFlag({
      authContext,
      permissionFlag: PermissionFlagType.SECURITY,
    });
  }

  async buildCanCallerFollowEvent(
    authContext: WorkspaceAuthContext | undefined,
  ): Promise<(event: Parameters<typeof canEventStartTrigger>[0]) => boolean> {
    const canFollowStandardEvents =
      await this.canFollowStandardEvents(authContext);

    return (event) =>
      canEventStartTrigger(event) &&
      (canFollowStandardEvents ||
        !isStandardTriggerEvent(event.universalIdentifier));
  }

  async assertCanFollowEventOrThrow({
    eventUniversalIdentifier,
    authContext,
  }: {
    eventUniversalIdentifier: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    if (
      isStandardTriggerEvent(eventUniversalIdentifier) &&
      !(await this.canFollowStandardEvents(authContext))
    ) {
      throw buildPermissionFlagDeniedException();
    }
  }
}
