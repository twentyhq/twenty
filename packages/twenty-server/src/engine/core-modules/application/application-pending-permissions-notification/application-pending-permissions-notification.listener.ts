import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_PERMISSIONS_PENDING_EVENT } from 'src/engine/core-modules/application/application-pending-permissions-notification/constants/application-permissions-pending-event.constant';
import { ApplicationPendingPermissionsNotificationService } from 'src/engine/core-modules/application/application-pending-permissions-notification/application-pending-permissions-notification.service';
import { type ApplicationPermissionsPendingEvent } from 'src/engine/core-modules/application/application-pending-permissions-notification/types/application-permissions-pending-event.type';
import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';

@Injectable()
export class ApplicationPendingPermissionsNotificationListener {
  constructor(
    private readonly applicationPendingPermissionsNotificationService: ApplicationPendingPermissionsNotificationService,
  ) {}

  @OnCustomBatchEvent(APPLICATION_PERMISSIONS_PENDING_EVENT)
  async handleApplicationPermissionsPending({
    workspaceId,
    events,
  }: CustomWorkspaceEventBatch<ApplicationPermissionsPendingEvent>): Promise<void> {
    if (!isDefined(workspaceId)) {
      return;
    }

    for (const event of events) {
      await this.applicationPendingPermissionsNotificationService.notifyApprovers(
        { workspaceId, ...event },
      );
    }
  }
}
