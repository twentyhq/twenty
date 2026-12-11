import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { isNonEmptyString } from '@sniptt/guards';
import { escapeForIlike, isDefined } from 'twenty-shared/utils';
import { Any, type Repository } from 'typeorm';

import { CalendarChannelVisibility } from 'twenty-shared/types';
import { TIMELINE_CALENDAR_EVENTS_DEFAULT_PAGE_SIZE } from 'src/engine/core-modules/calendar/constants/calendar.constants';
import { type TimelineCalendarEventSearchResultDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-event-search-result.dto';
import { type TimelineCalendarEventCallRecordingDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-event-call-recording.dto';
import { type TimelineCalendarEventParticipantDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-event-participant.dto';
import { type TimelineCalendarEventDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-event.dto';
import { type TimelineCalendarEventsWithTotalDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-events-with-total.dto';
import {
  TimelineCalendarEventException,
  TimelineCalendarEventExceptionCode,
} from 'src/engine/core-modules/calendar/timeline-calendar-event.exception';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { RelatedPersonIdsService } from 'src/engine/core-modules/related-person-ids/services/related-person-ids.service';
import { type TargetFilter } from 'src/engine/core-modules/target/utils/get-target-field-name-for-object-record.util';
import { MessageCalendarTargetReadinessService } from 'src/engine/core-modules/target/services/message-calendar-target-readiness.service';
import { TimelineReadService } from 'src/engine/core-modules/timeline-read/services/timeline-read.service';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type CalendarEventParticipantWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-event-participant.workspace-entity';
import { type CalendarEventWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-event.workspace-entity';
import { type CallRecordingWorkspaceEntity } from 'src/modules/call-recording/standard-objects/call-recording.workspace-entity';

@Injectable()
export class TimelineCalendarEventService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    private readonly relatedPersonIdsService: RelatedPersonIdsService,
    private readonly fileUrlService: FileUrlService,
    private readonly messageCalendarTargetReadinessService: MessageCalendarTargetReadinessService,
    private readonly timelineReadService: TimelineReadService,
  ) {}

  async getCalendarEventsFromPersonIds({
    personIds,
    workspaceId,
    page = 1,
    pageSize = TIMELINE_CALENDAR_EVENTS_DEFAULT_PAGE_SIZE,
    targetFilter,
  }: {
    personIds: string[];
    workspaceId: string;
    page: number;
    pageSize: number;
    targetFilter?: TargetFilter;
  }): Promise<TimelineCalendarEventsWithTotalDTO> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const offset = (page - 1) * pageSize;

      const calendarEventRepository =
        this.workspaceOrmManager.getRepository<CalendarEventWorkspaceEntity>(
          'calendarEvent',
        );

      if (
        !(await this.timelineReadService.canReadSomeRecords('calendarEvent'))
      ) {
        return {
          totalNumberOfCalendarEvents: 0,
          timelineCalendarEvents: [],
          relatedPersonIds: personIds,
        };
      }

      const where = {
        ...(isDefined(targetFilter)
          ? {
              calendarEventTargets: {
                [targetFilter.fieldName]: targetFilter.recordId,
              },
            }
          : {
              calendarEventParticipants: {
                personId: Any(personIds),
              },
            }),
      };

      const totalNumberOfCalendarEvents = await calendarEventRepository.count({
        where,
      });

      const calendarEventIds = await calendarEventRepository.find({
        where,
        select: {
          id: true,
          startsAt: true,
        },
        skip: offset,
        take: pageSize,
        order: {
          startsAt: 'DESC',
        },
      });

      const ids = calendarEventIds.map(({ id }) => id);

      if (ids.length <= 0) {
        return {
          totalNumberOfCalendarEvents,
          timelineCalendarEvents: [],
          relatedPersonIds: personIds,
        };
      }

      return {
        totalNumberOfCalendarEvents,
        timelineCalendarEvents: await this.formatTimelineCalendarEvents({
          calendarEventIds: ids,
          workspaceId,
        }),
        relatedPersonIds: personIds,
      };
    }, getWorkspaceAuthContext());
  }

  async getCalendarEventsFromObjectRecord({
    objectNameSingular,
    recordId,
    workspaceId,
    page = 1,
    pageSize = TIMELINE_CALENDAR_EVENTS_DEFAULT_PAGE_SIZE,
  }: {
    objectNameSingular: string;
    recordId: string;
    workspaceId: string;
    page: number;
    pageSize: number;
  }): Promise<TimelineCalendarEventsWithTotalDTO> {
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
        totalNumberOfCalendarEvents: 0,
        timelineCalendarEvents: [],
        relatedPersonIds: [],
      };
    }

    return this.getCalendarEventsFromPersonIds({
      personIds,
      workspaceId,
      page,
      pageSize,
      ...(isDefined(targetFilter) && { targetFilter }),
    });
  }

  async searchCalendarEventsFromObjectRecord({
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
  }): Promise<TimelineCalendarEventSearchResultDTO> {
    if (!isNonEmptyString(searchInput?.trim())) {
      const { timelineCalendarEvents } =
        await this.getCalendarEventsFromObjectRecord({
          objectNameSingular,
          recordId,
          workspaceId,
          page: 1,
          pageSize: TIMELINE_CALENDAR_EVENTS_DEFAULT_PAGE_SIZE,
        });

      return {
        recordTimelineCalendarEvents: timelineCalendarEvents,
        otherTimelineCalendarEvents: [],
      };
    }

    const [personIds, targetFilter, ownedCalendarChannelIds] =
      await Promise.all([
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
        this.findOwnedCalendarChannelIds({ userWorkspaceId, workspaceId }),
      ]);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const recordCalendarEventIds = await this.searchCalendarEventIds({
        searchInput,
        recordFilter: { targetFilter, personIds },
      });

      const otherCalendarEventIds = await this.searchCalendarEventIds({
        searchInput,
        calendarChannelIds: ownedCalendarChannelIds,
        excludedCalendarEventIds: recordCalendarEventIds,
      });

      const recordCalendarEventIdSet = new Set(recordCalendarEventIds);

      const timelineCalendarEvents = await this.formatTimelineCalendarEvents({
        calendarEventIds: [...recordCalendarEventIds, ...otherCalendarEventIds],
        workspaceId,
      });

      return {
        recordTimelineCalendarEvents: timelineCalendarEvents.filter(({ id }) =>
          recordCalendarEventIdSet.has(id),
        ),
        otherTimelineCalendarEvents: timelineCalendarEvents.filter(
          ({ id }) => !recordCalendarEventIdSet.has(id),
        ),
      };
    }, getWorkspaceAuthContext());
  }

  private async searchCalendarEventIds({
    searchInput,
    calendarChannelIds,
    recordFilter,
    excludedCalendarEventIds = [],
  }: {
    searchInput: string;
    calendarChannelIds?: string[];
    recordFilter?: { targetFilter?: TargetFilter; personIds: string[] };
    excludedCalendarEventIds?: string[];
  }): Promise<string[]> {
    const searchWords = searchInput
      .trim()
      .split(/\s+/)
      .filter(isNonEmptyString);

    if (
      searchWords.length === 0 ||
      (isDefined(calendarChannelIds) && calendarChannelIds.length === 0)
    ) {
      return [];
    }

    if (
      isDefined(recordFilter) &&
      !isDefined(recordFilter.targetFilter) &&
      recordFilter.personIds.length === 0
    ) {
      return [];
    }

    const calendarEventRepository =
      this.workspaceOrmManager.getRepository<CalendarEventWorkspaceEntity>(
        'calendarEvent',
      );

    if (!(await this.timelineReadService.canReadSomeRecords('calendarEvent'))) {
      return [];
    }

    const queryBuilder = calendarEventRepository
      .createQueryBuilder('calendarEvent')
      .select('calendarEvent.id', 'id')
      .addSelect('calendarEvent.startsAt', 'startsAt');

    if (isDefined(calendarChannelIds)) {
      queryBuilder
        .innerJoin(
          'calendarEvent.calendarChannelEventAssociations',
          'calendarChannelEventAssociations',
        )
        .andWhere(
          'calendarChannelEventAssociations.calendarChannelId IN (:...calendarChannelIds)',
          { calendarChannelIds },
        );
    }

    searchWords.forEach((searchWord, index) => {
      const parameterName = `searchWord${index}`;

      queryBuilder.andWhereReadingUnreadableColumnsAsNull({
        condition: `calendarEvent.title ILIKE :${parameterName}`,
        parameters: {
          [parameterName]: `%${escapeForIlike(searchWord)}%`,
        },
      });
    });

    if (isDefined(recordFilter?.targetFilter)) {
      queryBuilder
        .innerJoin('calendarEvent.calendarEventTargets', 'calendarEventTargets')
        .andWhere(
          `calendarEventTargets.${recordFilter.targetFilter.fieldName} = :targetRecordId`,
          { targetRecordId: recordFilter.targetFilter.recordId },
        );
    } else if (isDefined(recordFilter)) {
      queryBuilder
        .innerJoin(
          'calendarEvent.calendarEventParticipants',
          'calendarEventParticipants',
        )
        .andWhere('calendarEventParticipants.personId IN (:...personIds)', {
          personIds: recordFilter.personIds,
        });
    }

    if (excludedCalendarEventIds.length > 0) {
      queryBuilder.andWhere(
        'calendarEvent.id NOT IN (:...excludedCalendarEventIds)',
        { excludedCalendarEventIds },
      );
    }

    const calendarEvents = await queryBuilder
      .groupBy('calendarEvent.id')
      .addGroupBy('calendarEvent.startsAt')
      .orderBy('calendarEvent.startsAt', 'DESC')
      .limit(TIMELINE_CALENDAR_EVENTS_DEFAULT_PAGE_SIZE)
      .getRawMany<{ id: string }>();

    return calendarEvents.map(({ id }) => id);
  }

  private async findOwnedCalendarChannelIds({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<string[]> {
    const calendarChannels = await this.calendarChannelRepository.find({
      where: { workspaceId, connectedAccount: { userWorkspaceId } },
      select: { id: true },
    });

    return calendarChannels.map((calendarChannel) => calendarChannel.id);
  }

  private async formatTimelineCalendarEvents({
    calendarEventIds: ids,
    workspaceId,
  }: {
    calendarEventIds: string[];
    workspaceId: string;
  }): Promise<TimelineCalendarEventDTO[]> {
    if (ids.length === 0) {
      return [];
    }

    const [
      readableEventFields,
      readableParticipantFields,
      readableCallRecordingFields,
    ] = await Promise.all([
      this.timelineReadService.findReadableFields({
        objectNameSingular: 'calendarEvent',
        fieldNames: [
          'id',
          'title',
          'description',
          'isCanceled',
          'isFullDay',
          'startsAt',
          'endsAt',
          'location',
          'conferenceSolution',
          'conferenceLink',
        ],
      }),
      this.timelineReadService.findReadableFields({
        objectNameSingular: 'calendarEventParticipant',
        fieldNames: [
          'id',
          'calendarEvent',
          'person',
          'workspaceMember',
          'handle',
          'displayName',
        ],
      }),
      this.timelineReadService.findReadableFields({
        objectNameSingular: 'callRecording',
        fieldNames: ['id', 'status', 'applicationId', 'calendarEvent'],
      }),
    ]);

    if (
      !readableEventFields.canRead ||
      !readableEventFields.readableFieldNames.has('id')
    ) {
      return [];
    }

    const events = await this.workspaceOrmManager
      .getRepository<CalendarEventWorkspaceEntity>('calendarEvent')
      .find({ where: { id: Any(ids) }, select: readableEventFields.select });

    const participants =
      readableParticipantFields.canRead &&
      readableParticipantFields.readableFieldNames.has('calendarEvent')
        ? await this.workspaceOrmManager
            .getRepository<CalendarEventParticipantWorkspaceEntity>(
              'calendarEventParticipant',
            )
            .find({
              where: { calendarEventId: Any(ids) },
              select: readableParticipantFields.select,
            })
        : [];

    const callRecordings =
      readableCallRecordingFields.canRead &&
      readableCallRecordingFields.readableFieldNames.has('calendarEvent')
        ? await this.workspaceOrmManager
            .getRepository<CallRecordingWorkspaceEntity>('callRecording')
            .find({
              where: { calendarEventId: Any(ids) },
              select: readableCallRecordingFields.select,
            })
        : [];

    const { personById, workspaceMemberById } =
      await this.timelineReadService.findPeopleAndWorkspaceMembers({
        personIds: participants
          .map((participant) => participant.personId)
          .filter(isDefined),
        workspaceMemberIds: participants
          .map((participant) => participant.workspaceMemberId)
          .filter(isDefined),
      });

    const participantsByCalendarEventId = new Map<
      string,
      TimelineCalendarEventParticipantDTO[]
    >();

    for (const participant of participants) {
      const person = isDefined(participant.personId)
        ? personById.get(participant.personId)
        : undefined;
      const workspaceMember = isDefined(participant.workspaceMemberId)
        ? workspaceMemberById.get(participant.workspaceMemberId)
        : undefined;
      const personAvatarFileUrl =
        await this.fileUrlService.signFirstFilesFieldFileUrl({
          filesFieldValue: person?.avatarFile,
          workspaceId,
        });
      const eventParticipants =
        participantsByCalendarEventId.get(participant.calendarEventId) ?? [];

      eventParticipants.push({
        personId: participant.personId ?? null,
        workspaceMemberId: participant.workspaceMemberId ?? null,
        firstName:
          person?.name?.firstName || workspaceMember?.name?.firstName || '',
        lastName:
          person?.name?.lastName || workspaceMember?.name?.lastName || '',
        displayName:
          person?.name?.firstName ||
          person?.name?.lastName ||
          workspaceMember?.name?.firstName ||
          workspaceMember?.name?.lastName ||
          participant.displayName ||
          participant.handle ||
          '',
        avatarUrl:
          personAvatarFileUrl ||
          person?.avatarUrl ||
          workspaceMember?.avatarUrl ||
          '',
        handle: participant.handle ?? '',
      });
      participantsByCalendarEventId.set(
        participant.calendarEventId,
        eventParticipants,
      );
    }

    const callRecordingsByCalendarEventId = new Map<
      string,
      TimelineCalendarEventCallRecordingDTO[]
    >();

    for (const callRecording of callRecordings) {
      if (!isDefined(callRecording.calendarEventId)) {
        continue;
      }

      const eventCallRecordings =
        callRecordingsByCalendarEventId.get(callRecording.calendarEventId) ??
        [];

      eventCallRecordings.push({
        id: callRecording.id,
        status: callRecording.status,
        applicationId: callRecording.applicationId ?? null,
      });
      callRecordingsByCalendarEventId.set(
        callRecording.calendarEventId,
        eventCallRecordings,
      );
    }

    const { readableFieldNames } = readableEventFields;
    const readRestrictedText = ({
      fieldName,
      value,
    }: {
      fieldName: 'title' | 'description';
      value: string | null;
    }) =>
      readableFieldNames.has(fieldName)
        ? (value ?? '')
        : FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED;

    return events
      .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
      .map((event) => {
        const title = readRestrictedText({
          fieldName: 'title',
          value: event.title,
        });

        return {
          id: event.id,
          title,
          description: readRestrictedText({
            fieldName: 'description',
            value: event.description,
          }),
          isCanceled: event.isCanceled ?? false,
          isFullDay: event.isFullDay ?? false,
          startsAt: this.toEventDateOrThrow({ event, fieldName: 'startsAt' }),
          endsAt: this.toEventDateOrThrow({ event, fieldName: 'endsAt' }),
          location: event.location ?? '',
          conferenceSolution: event.conferenceSolution ?? '',
          conferenceLink: event.conferenceLink,
          participants: participantsByCalendarEventId.get(event.id) ?? [],
          callRecordings: callRecordingsByCalendarEventId.get(event.id) ?? [],
          visibility:
            title === FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED
              ? CalendarChannelVisibility.METADATA
              : CalendarChannelVisibility.SHARE_EVERYTHING,
        };
      });
  }

  private toEventDateOrThrow({
    event,
    fieldName,
  }: {
    event: Pick<CalendarEventWorkspaceEntity, 'id' | 'startsAt' | 'endsAt'>;
    fieldName: 'startsAt' | 'endsAt';
  }): Date {
    const value = event[fieldName];

    if (!isDefined(value)) {
      throw new TimelineCalendarEventException({
        message: `Calendar event ${event.id} has no ${fieldName}`,
        code: TimelineCalendarEventExceptionCode.CALENDAR_EVENT_DATE_MISSING,
      });
    }

    return new Date(value);
  }
}
