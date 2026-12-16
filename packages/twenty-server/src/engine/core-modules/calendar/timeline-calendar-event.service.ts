import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import omit from 'lodash.omit';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { isNonEmptyString } from '@sniptt/guards';
import { escapeForIlike, isDefined } from 'twenty-shared/utils';
import { Any, type Repository } from 'typeorm';

import { CalendarChannelVisibility } from 'twenty-shared/types';
import { TIMELINE_CALENDAR_EVENTS_DEFAULT_PAGE_SIZE } from 'src/engine/core-modules/calendar/constants/calendar.constants';
import { type TimelineCalendarEventSearchResultDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-event-search-result.dto';
import { type TimelineCalendarEventDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-event.dto';
import { type TimelineCalendarEventsWithTotalDTO } from 'src/engine/core-modules/calendar/dtos/timeline-calendar-events-with-total.dto';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { RelatedPersonIdsService } from 'src/engine/core-modules/related-person-ids/services/related-person-ids.service';
import { type TargetFilter } from 'src/engine/core-modules/target/utils/get-target-field-name-for-object-record.util';
import { MessageCalendarTargetReadinessService } from 'src/engine/core-modules/target/services/message-calendar-target-readiness.service';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type CalendarEventWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-event.workspace-entity';
import { type CallRecordingStatus } from 'src/modules/call-recording/common/enums/call-recording-status.enum';
import { type CallRecordingWorkspaceEntity } from 'src/modules/call-recording/standard-objects/call-recording.workspace-entity';
import { type CalendarEventParticipantWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-event-participant.workspace-entity';
import { type PersonWorkspaceEntity } from 'src/modules/person/standard-objects/person.workspace-entity';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

@Injectable()
export class TimelineCalendarEventService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    private readonly relatedPersonIdsService: RelatedPersonIdsService,
    private readonly fileUrlService: FileUrlService,
    private readonly messageCalendarTargetReadinessService: MessageCalendarTargetReadinessService,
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

      if (!(await this.canReadCalendarEventTimeline(calendarEventRepository))) {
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
        select: ['id'],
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
    const isRecordReadable =
      await this.relatedPersonIdsService.isRecordReadable({
        objectNameSingular,
        recordId,
      });

    if (!isRecordReadable) {
      return {
        totalNumberOfCalendarEvents: 0,
        timelineCalendarEvents: [],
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
    const isRecordReadable =
      await this.relatedPersonIdsService.isRecordReadable({
        objectNameSingular,
        recordId,
      });

    if (!isRecordReadable) {
      return {
        recordTimelineCalendarEvents: [],
        otherTimelineCalendarEvents: [],
      };
    }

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

    if (!(await this.canReadCalendarEventTimeline(calendarEventRepository))) {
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

  private async canReadCalendarEventTimeline(
    calendarEventRepository: WorkspaceRepository<CalendarEventWorkspaceEntity>,
  ): Promise<boolean> {
    if (!(await calendarEventRepository.canReadSomeRecords())) {
      return false;
    }

    const calendarEventSelect =
      await calendarEventRepository.findReadableColumnsSelect();

    return isDefined(calendarEventSelect.startsAt);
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

    const callRecordingRepository =
      this.workspaceOrmManager.getRepository<CallRecordingWorkspaceEntity>(
        'callRecording',
      );

    const calendarEventRepository =
      this.workspaceOrmManager.getRepository<CalendarEventWorkspaceEntity>(
        'calendarEvent',
      );
    const participantRepository =
      this.workspaceOrmManager.getRepository<CalendarEventParticipantWorkspaceEntity>(
        'calendarEventParticipant',
      );
    const personRepository =
      this.workspaceOrmManager.getRepository<PersonWorkspaceEntity>('person');
    const workspaceMemberRepository =
      this.workspaceOrmManager.getRepository<WorkspaceMemberWorkspaceEntity>(
        'workspaceMember',
      );

    const [
      canReadParticipants,
      canReadPeople,
      canReadWorkspaceMembers,
      canReadCallRecordings,
    ] = await Promise.all(
      [
        participantRepository,
        personRepository,
        workspaceMemberRepository,
        callRecordingRepository,
      ].map((repository) => repository.canReadSomeRecords()),
    );

    const calendarEventSelect =
      await calendarEventRepository.findReadableColumnsSelect();
    const events = (
      await calendarEventRepository.find({
        select: calendarEventSelect,
        where: {
          id: Any(ids),
        },
      })
    ).map((event) => ({
      ...event,
      title: isDefined(calendarEventSelect.title)
        ? event.title
        : FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      description: isDefined(calendarEventSelect.description)
        ? event.description
        : FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
    }));

    const participants = canReadParticipants
      ? await participantRepository.find({
          select: await participantRepository.findReadableColumnsSelect(),
          where: {
            calendarEventId: Any(ids),
          },
        })
      : [];

    const [people, workspaceMembers] = await Promise.all([
      canReadPeople
        ? personRepository.find({
            select: await personRepository.findReadableColumnsSelect(),
            where: {
              id: Any(
                participants.map(({ personId }) => personId).filter(isDefined),
              ),
            },
          })
        : [],
      canReadWorkspaceMembers
        ? workspaceMemberRepository.find({
            select: await workspaceMemberRepository.findReadableColumnsSelect(),
            where: {
              id: Any(
                participants
                  .map(({ workspaceMemberId }) => workspaceMemberId)
                  .filter(isDefined),
              ),
            },
          })
        : [],
    ]);

    const personById = new Map(people.map((person) => [person.id, person]));
    const workspaceMemberById = new Map(
      workspaceMembers.map((workspaceMember) => [
        workspaceMember.id,
        workspaceMember,
      ]),
    );

    const callRecordingSelect = canReadCallRecordings
      ? await callRecordingRepository.findReadableColumnsSelect()
      : {};
    const callRecordings =
      isDefined(callRecordingSelect.status) &&
      isDefined(callRecordingSelect.calendarEventId)
        ? await callRecordingRepository.find({
            where: {
              calendarEventId: Any(ids),
            },
            select: {
              id: true,
              status: true,
              applicationId: isDefined(callRecordingSelect.applicationId),
              calendarEventId: true,
            },
          })
        : [];

    const callRecordingsByCalendarEventId = callRecordings.reduce<
      Map<
        string,
        {
          id: string;
          status: CallRecordingStatus;
          applicationId: string | null;
        }[]
      >
    >((acc, callRecording) => {
      if (!isDefined(callRecording.calendarEventId)) {
        return acc;
      }

      const existing = acc.get(callRecording.calendarEventId) ?? [];

      existing.push({
        id: callRecording.id,
        status: callRecording.status,
        applicationId: callRecording.applicationId ?? null,
      });
      acc.set(callRecording.calendarEventId, existing);

      return acc;
    }, new Map());

    const orderedEvents = events.sort(
      (a, b) => ids.indexOf(a.id) - ids.indexOf(b.id),
    );

    const timelineCalendarEventPromises = orderedEvents.map(async (event) => {
      const participantPromises = participants
        .filter(({ calendarEventId }) => calendarEventId === event.id)
        .map(async (calendarEventParticipant) => {
          const participant = {
            ...calendarEventParticipant,
            person: isDefined(calendarEventParticipant.personId)
              ? personById.get(calendarEventParticipant.personId)
              : undefined,
            workspaceMember: isDefined(
              calendarEventParticipant.workspaceMemberId,
            )
              ? workspaceMemberById.get(
                  calendarEventParticipant.workspaceMemberId,
                )
              : undefined,
          };

          const personAvatarFileUrl =
            await this.fileUrlService.signFirstFilesFieldFileUrl({
              filesFieldValue: participant.person?.avatarFile,
              workspaceId,
            });

          return {
            calendarEventId: event.id,
            personId: participant.personId ?? null,
            workspaceMemberId: participant.workspaceMemberId ?? null,
            firstName:
              participant.person?.name?.firstName ||
              participant.workspaceMember?.name.firstName ||
              '',
            lastName:
              participant.person?.name?.lastName ||
              participant.workspaceMember?.name.lastName ||
              '',
            displayName:
              participant.person?.name?.firstName ||
              participant.person?.name?.lastName ||
              participant.workspaceMember?.name.firstName ||
              participant.workspaceMember?.name.lastName ||
              participant.displayName ||
              participant.handle ||
              '',
            avatarUrl:
              personAvatarFileUrl ||
              participant.person?.avatarUrl ||
              participant.workspaceMember?.avatarUrl ||
              '',
            handle: participant.handle ?? '',
          };
        });

      const timelineParticipants = await Promise.all(participantPromises);

      return {
        ...omit(event, ['calendarEventParticipants']),
        title: event.title ?? '',
        description: event.description ?? '',
        isCanceled: event.isCanceled ?? false,
        isFullDay: event.isFullDay ?? false,
        startsAt: event.startsAt as unknown as Date,
        endsAt: (event.endsAt ?? event.startsAt) as unknown as Date,
        conferenceLink: event.conferenceLink ?? {
          primaryLinkLabel: '',
          primaryLinkUrl: '',
          secondaryLinks: null,
        },
        participants: timelineParticipants,
        callRecordings: callRecordingsByCalendarEventId.get(event.id) ?? [],
        visibility:
          event.title === FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED
            ? CalendarChannelVisibility.METADATA
            : CalendarChannelVisibility.SHARE_EVERYTHING,
        location: event.location ?? '',
        conferenceSolution: event.conferenceSolution ?? '',
      };
    });

    return Promise.all(timelineCalendarEventPromises);
  }
}
