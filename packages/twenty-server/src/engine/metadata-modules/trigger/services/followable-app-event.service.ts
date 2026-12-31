import { Injectable } from '@nestjs/common';

import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { EventTriggerAccessService } from 'src/engine/metadata-modules/event-metadata/services/event-trigger-access.service';
import { type FollowableAppEvent } from 'src/engine/metadata-modules/trigger/types/followable-app-event.type';
import { type TriggerCaller } from 'src/engine/metadata-modules/trigger/types/trigger-caller.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class FollowableAppEventService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationAccessService: ApplicationAccessService,
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
    private readonly eventTriggerAccessService: EventTriggerAccessService,
  ) {}

  async findFollowableAppEvents({
    workspaceId,
    authContext,
    callingApplication,
  }: TriggerCaller): Promise<FollowableAppEvent[]> {
    const { flatEventMetadataMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatEventMetadataMaps',
        'flatApplicationMaps',
      ]);
    const reachableFlatEventMetadatas =
      await this.applicationAccessService.filterReachable({
        items: Object.values(
          flatEventMetadataMaps.byUniversalIdentifier,
        ).filter(isDefined),
        authContext,
        callingApplication,
        operation: 'read',
      });

    const followableAppEvents = await Promise.all(
      reachableFlatEventMetadatas.map(async (flatEventMetadata) => {
        const { applicationId, schema } = flatEventMetadata;
        const application = findActiveFlatApplicationById(
          flatApplicationMaps,
          applicationId,
        );

        if (
          !isDefined(application) ||
          !(await this.eventTriggerAccessService.canListenToEvent({
            eventUniversalIdentifier: flatEventMetadata.universalIdentifier,
            authContext,
          }))
        ) {
          return undefined;
        }

        return {
          flatEventMetadata,
          applicationName: application.name,
          ...(isDefined(getEventSchemaConnectionPropertyName(schema)) && {
            connectedAccounts:
              await this.connectedAccountMetadataService.findApplicationConnectedAccountsUsableByCaller(
                {
                  applicationId,
                  workspaceId,
                  userWorkspaceId: isDefined(authContext)
                    ? getUserWorkspaceIdFromAuthContext(authContext)
                    : undefined,
                },
              ),
          }),
        };
      }),
    );

    return followableAppEvents.filter(isDefined);
  }
}
