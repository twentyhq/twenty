import { UseGuards, UseInterceptors, UseFilters } from '@nestjs/common';
import { Args, Mutation, Parent, Query, ResolveField } from '@nestjs/graphql';

import {
  CalendarChannelSyncStage,
  CalendarChannelSyncStatus,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { CalendarChannelMetadataService } from 'src/engine/metadata-modules/calendar-channel/calendar-channel-metadata.service';
import { CalendarChannelDTO } from 'src/engine/metadata-modules/calendar-channel/dtos/calendar-channel.dto';
import { UpdateCalendarChannelInput } from 'src/engine/metadata-modules/calendar-channel/dtos/update-calendar-channel.input';
import { ConnectedAccountPublicDTO } from 'src/engine/metadata-modules/connected-account/dtos/connected-account-public.dto';
import { CalendarChannelGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/calendar-channel/interceptors/calendar-channel-graphql-api-exception.interceptor';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

const CALENDAR_CHANNEL_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};

@UseInterceptors(CalendarChannelGraphqlApiExceptionInterceptor)
@MetadataResolver(() => CalendarChannelDTO)
@UseFilters(AuthGraphqlApiExceptionFilter)
export class CalendarChannelResolver {
  constructor(
    private readonly calendarChannelMetadataService: CalendarChannelMetadataService,
    private readonly calendarChannelSyncStatusService: CalendarChannelSyncStatusService,
  ) {}

  @ResolveField('connectedAccount', () => ConnectedAccountPublicDTO, {
    nullable: true,
  })
  @UseGuards(NoPermissionGuard)
  async connectedAccount(
    @Parent() calendarChannel: CalendarChannelDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true }) userWorkspaceId?: string,
  ): Promise<ConnectedAccountPublicDTO | null> {
    return this.calendarChannelMetadataService.findPublicConnectedAccountForCaller(
      {
        connectedAccountId: calendarChannel.connectedAccountId,
        workspaceId: workspace.id,
        userWorkspaceId,
      },
    );
  }

  @Query(() => [CalendarChannelDTO])
  @UseGuards(AccessPolicyGuard(CALENDAR_CHANNEL_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async myCalendarChannels(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @Args('connectedAccountId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    connectedAccountId?: string,
  ): Promise<CalendarChannelDTO[]> {
    if (connectedAccountId) {
      return this.calendarChannelMetadataService.findByConnectedAccountIdForUser(
        {
          connectedAccountId,
          userWorkspaceId,
          workspaceId: workspace.id,
        },
      );
    }

    return this.calendarChannelMetadataService.findByUserWorkspaceId({
      userWorkspaceId,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => CalendarChannelDTO)
  @UseGuards(AccessPolicyGuard(CALENDAR_CHANNEL_ACCESS_POLICY))
  async updateCalendarChannel(
    @Args('input') input: UpdateCalendarChannelInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ): Promise<CalendarChannelDTO> {
    const calendarChannel =
      await this.calendarChannelMetadataService.verifyOwnership({
        id: input.id,
        userWorkspaceId,
        workspaceId: workspace.id,
      });

    const isSyncTurnedOffWhileImporting =
      input.update.isSyncEnabled === false &&
      calendarChannel.syncStatus === CalendarChannelSyncStatus.ONGOING;

    if (isSyncTurnedOffWhileImporting) {
      await this.calendarChannelMetadataService.update({
        id: input.id,
        workspaceId: workspace.id,
        data: {
          syncStatus: isDefined(calendarChannel.syncedAt)
            ? CalendarChannelSyncStatus.ACTIVE
            : CalendarChannelSyncStatus.NOT_SYNCED,
        },
      });
    }

    const updatedCalendarChannel =
      await this.calendarChannelMetadataService.update({
        id: input.id,
        workspaceId: workspace.id,
        data: input.update,
      });

    const hasStartedSyncing =
      calendarChannel.syncStage !==
      CalendarChannelSyncStage.PENDING_CONFIGURATION;

    const hasExcludePrivateEventsChanged =
      isDefined(input.update.excludePrivateEvents) &&
      input.update.excludePrivateEvents !==
        calendarChannel.excludePrivateEvents;

    if (hasStartedSyncing && hasExcludePrivateEventsChanged) {
      await this.calendarChannelSyncStatusService.resetAndMarkAsCalendarEventListFetchPending(
        [calendarChannel.id],
        workspace.id,
      );
    }

    return updatedCalendarChannel;
  }
}
