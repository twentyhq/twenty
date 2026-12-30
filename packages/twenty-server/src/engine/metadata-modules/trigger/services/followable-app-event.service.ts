import { Injectable } from '@nestjs/common';

import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { StandardEventAccessService } from 'src/engine/metadata-modules/event-metadata/services/standard-event-access.service';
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
    private readonly standardEventAccessService: StandardEventAccessService,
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
    const canCallerFollowEvent =
      await this.standardEventAccessService.buildCanCallerFollowEvent(
        authContext,
      );
    const reachableFlatEventMetadatas =
      await this.applicationAccessService.filterReachable({
        items: Object.values(flatEventMetadataMaps.byUniversalIdentifier)
          .filter(isDefined)
          .filter(canCallerFollowEvent),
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

        if (!isDefined(application)) {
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
