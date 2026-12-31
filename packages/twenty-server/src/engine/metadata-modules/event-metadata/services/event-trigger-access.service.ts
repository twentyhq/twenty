import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getEventTriggerRule } from 'src/engine/metadata-modules/event-metadata/utils/get-event-trigger-rule.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class EventTriggerAccessService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  async canListenToEvent({
    eventUniversalIdentifier,
    authContext,
  }: {
    eventUniversalIdentifier: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<boolean> {
    const { canStartTrigger, requiredPermissionFlag } = getEventTriggerRule(
      eventUniversalIdentifier,
    );

    return (
      canStartTrigger &&
      (!isDefined(requiredPermissionFlag) ||
        (await this.settingPermissionsService.hasPermissionFlag({
          authContext,
          permissionFlag: requiredPermissionFlag,
        })))
    );
  }
}
