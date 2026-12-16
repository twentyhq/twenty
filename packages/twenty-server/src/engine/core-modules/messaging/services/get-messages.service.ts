import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { TIMELINE_THREADS_DEFAULT_PAGE_SIZE } from 'src/engine/core-modules/messaging/constants/messaging.constants';
import { type TimelineThreadChannelFilterInput } from 'src/engine/core-modules/messaging/dtos/timeline-thread-channel-filter.input';
import { type TimelineThreadChannelDTO } from 'src/engine/core-modules/messaging/dtos/timeline-thread-channel.dto';
import { type TimelineThreadSearchResultDTO } from 'src/engine/core-modules/messaging/dtos/timeline-thread-search-result.dto';
import { type TimelineThreadDTO } from 'src/engine/core-modules/messaging/dtos/timeline-thread.dto';
import { type TimelineThreadsWithTotalDTO } from 'src/engine/core-modules/messaging/dtos/timeline-threads-with-total.dto';
import { TimelineMessagingService } from 'src/engine/core-modules/messaging/services/timeline-messaging.service';
import { formatThreads } from 'src/engine/core-modules/messaging/utils/format-threads.util';
import { RelatedPersonIdsService } from 'src/engine/core-modules/related-person-ids/services/related-person-ids.service';
import { type TargetFilter } from 'src/engine/core-modules/target/utils/get-target-field-name-for-object-record.util';
import { MessageCalendarTargetReadinessService } from 'src/engine/core-modules/target/services/message-calendar-target-readiness.service';

@Injectable()
export class GetMessagesService {
  constructor(
    private readonly timelineMessagingService: TimelineMessagingService,
    private readonly relatedPersonIdsService: RelatedPersonIdsService,
    private readonly messageCalendarTargetReadinessService: MessageCalendarTargetReadinessService,
  ) {}

  async getMessagesFromPersonIds({
    personIds,
    workspaceId,
    page = 1,
    pageSize = TIMELINE_THREADS_DEFAULT_PAGE_SIZE,
    targetFilter,
    channel,
  }: {
    personIds: string[];
    workspaceId: string;
    page?: number;
    pageSize?: number;
    targetFilter?: TargetFilter;
    channel?: TimelineThreadChannelFilterInput;
  }): Promise<TimelineThreadsWithTotalDTO> {
    const offset = (page - 1) * pageSize;

    const messageChannelIds = isDefined(channel)
      ? await this.timelineMessagingService.findMessageChannelIdsMatchingChannel(
          { workspaceId, channel },
        )
      : undefined;

    const { messageThreads, totalNumberOfThreads } =
      await this.timelineMessagingService.getAndCountMessageThreads({
        personIds,
        offset,
        pageSize,
        targetFilter,
        messageChannelIds,
      });

    if (!messageThreads) {
      return {
        totalNumberOfThreads: 0,
        timelineThreads: [],
        relatedPersonIds: personIds,
      };
    }

    return {
      totalNumberOfThreads,
      timelineThreads: await this.formatTimelineThreads({
        messageThreads,
        workspaceId,
      }),
      relatedPersonIds: personIds,
    };
  }

  async searchMessagesFromObjectRecord({
    userWorkspaceId,
    objectNameSingular,
    recordId,
    workspaceId,
    searchInput,
  }: {
    userWorkspaceId: string;
    objectNameSingular: string;
    recordId: string;
    workspaceId: string;
    searchInput?: string;
  }): Promise<TimelineThreadSearchResultDTO> {
    const isRecordReadable =
      await this.relatedPersonIdsService.isRecordReadable({
        objectNameSingular,
        recordId,
      });

    if (!isRecordReadable) {
      return { recordTimelineThreads: [], otherTimelineThreads: [] };
    }

    if (!isNonEmptyString(searchInput?.trim())) {
      const { timelineThreads } = await this.getMessagesFromObjectRecord({
        objectNameSingular,
        recordId,
        workspaceId,
      });

      return {
        recordTimelineThreads: timelineThreads,
        otherTimelineThreads: [],
      };
    }

    const [personIds, targetFilter, ownedMessageChannelIds] = await Promise.all(
      [
        this.relatedPersonIdsService.getRelatedPersonIds({
          workspaceId,
          objectNameSingular,
          recordId,
        }),
        this.messageCalendarTargetReadinessService.resolveTargetFilter({
          objectNameSingular,
          recordId,
          workspaceId,
        }),
        this.timelineMessagingService.findOwnedMessageChannelIds({
          userWorkspaceId,
          workspaceId,
        }),
      ],
    );

    const recordMessageThreads =
      await this.timelineMessagingService.searchMessageThreads({
        searchInput,
        recordFilter: { targetFilter, personIds },
      });

    // The fallback searches only the viewer's own mailboxes, as nothing else narrows it down
    const otherMessageThreads =
      await this.timelineMessagingService.searchMessageThreads({
        searchInput,
        messageChannelIds: ownedMessageChannelIds,
        excludedMessageThreadIds: recordMessageThreads.map(({ id }) => id),
      });

    const recordMessageThreadIds = new Set(
      recordMessageThreads.map(({ id }) => id),
    );

    const timelineThreads = await this.formatTimelineThreads({
      messageThreads: [...recordMessageThreads, ...otherMessageThreads],
      workspaceId,
    });

    return {
      recordTimelineThreads: timelineThreads.filter(({ id }) =>
        recordMessageThreadIds.has(id),
      ),
      otherTimelineThreads: timelineThreads.filter(
        ({ id }) => !recordMessageThreadIds.has(id),
      ),
    };
  }

  private async formatTimelineThreads({
    messageThreads,
    workspaceId,
  }: {
    messageThreads: Parameters<typeof formatThreads>[0];
    workspaceId: string;
  }): Promise<TimelineThreadDTO[]> {
    if (messageThreads.length === 0) {
      return [];
    }

    const messageThreadIds = messageThreads.map(
      (messageThread) => messageThread.id,
    );

    const [threadParticipantsByThreadId, threadChannelByThreadId] =
      await Promise.all([
        this.timelineMessagingService.getThreadParticipantsByThreadId({
          messageThreadIds,
          workspaceId,
        }),
        this.timelineMessagingService.getThreadChannelByThreadId({
          messageThreadIds,
          workspaceId,
        }),
      ]);

    return formatThreads(
      messageThreads,
      threadParticipantsByThreadId,
      threadChannelByThreadId,
    );
  }

  async getMessagesFromObjectRecord({
    objectNameSingular,
    recordId,
    workspaceId,
    page = 1,
    pageSize = TIMELINE_THREADS_DEFAULT_PAGE_SIZE,
    channel,
  }: {
    objectNameSingular: string;
    recordId: string;
    workspaceId: string;
    page?: number;
    pageSize?: number;
    channel?: TimelineThreadChannelFilterInput;
  }): Promise<TimelineThreadsWithTotalDTO> {
    const isRecordReadable =
      await this.relatedPersonIdsService.isRecordReadable({
        objectNameSingular,
        recordId,
      });

    if (!isRecordReadable) {
      return {
        totalNumberOfThreads: 0,
        timelineThreads: [],
        relatedPersonIds: [],
      };
    }

    const personIds = await this.relatedPersonIdsService.getRelatedPersonIds({
      workspaceId,
      objectNameSingular,
      recordId,
    });
    const targetFilter =
      await this.messageCalendarTargetReadinessService.resolveTargetFilter({
        objectNameSingular,
        recordId,
        workspaceId,
      });

    if (!isDefined(targetFilter) && personIds.length === 0) {
      return {
        totalNumberOfThreads: 0,
        timelineThreads: [],
        relatedPersonIds: [],
      };
    }

    return this.getMessagesFromPersonIds({
      personIds,
      workspaceId,
      page,
      pageSize,
      targetFilter,
      channel,
    });
  }

  async getChannelsFromObjectRecord({
    objectNameSingular,
    recordId,
    workspaceId,
  }: {
    objectNameSingular: string;
    recordId: string;
    workspaceId: string;
  }): Promise<TimelineThreadChannelDTO[]> {
    const isRecordReadable =
      await this.relatedPersonIdsService.isRecordReadable({
        objectNameSingular,
        recordId,
      });

    if (!isRecordReadable) {
      return [];
    }

    const [personIds, targetFilter] = await Promise.all([
      this.relatedPersonIdsService.getRelatedPersonIds({
        workspaceId,
        objectNameSingular,
        recordId,
      }),
      this.messageCalendarTargetReadinessService.resolveTargetFilter({
        objectNameSingular,
        recordId,
        workspaceId,
      }),
    ]);

    if (!isDefined(targetFilter) && personIds.length === 0) {
      return [];
    }

    return this.timelineMessagingService.getRecordThreadChannels({
      workspaceId,
      objectNameSingular,
      recordId,
      personIds,
      targetFilter,
    });
  }
}
