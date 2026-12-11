import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { GET_TIMELINE_THREADS_WITH_VISIBILITY_QUERY } from 'test/integration/graphql/utils/get-timeline-threads-with-visibility-query.util';
import { SEARCH_RECORD_TIMELINE_THREAD_IDS_QUERY } from 'test/integration/graphql/utils/search-record-timeline-thread-ids-query.util';
import { GET_TIMELINE_CALENDAR_EVENTS_WITH_VISIBILITY_QUERY } from 'test/integration/graphql/utils/get-timeline-calendar-events-with-visibility-query.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { upsertFieldPermissions } from 'test/integration/metadata/suites/field-permission/utils/upsert-field-permissions.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { syncChannelVisibilityRules } from 'test/integration/permissions/channel-visibility/utils/sync-channel-visibility-rules.util';
import { updateMessageChannelVisibility } from 'test/integration/permissions/channel-visibility/utils/update-message-channel-visibility.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  grantRoleWideAccessToChannelObjects,
  revokeRoleWideAccessToChannelObjects,
} from 'test/integration/utils/role-wide-access-to-channel-objects.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import {
  CalendarChannelVisibility,
  MessageChannelVisibility,
} from 'twenty-shared/types';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { CALENDAR_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/calendar-channel-seed-ids.constant';
import { MESSAGE_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-channel-seed-ids.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const RESTRICTED = FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED;

const COMPANY_ID = '20202020-7c51-4000-8000-000000000001';
const JONY_THREAD_ID = '20202020-7c51-4000-8000-000000000002';
const JONY_MESSAGE_ID = '20202020-7c51-4000-8000-000000000003';
const SHARED_THREAD_ID = '20202020-7c51-4000-8000-000000000004';
const SHARED_PHIL_MESSAGE_ID = '20202020-7c51-4000-8000-000000000005';
const SHARED_JONY_MESSAGE_ID = '20202020-7c51-4000-8000-000000000006';
const CALENDAR_EVENT_ID = '20202020-7c51-4000-8000-000000000007';
const CALENDAR_EVENT_TARGET_ID = '20202020-7c51-4000-8000-000000000008';
const CALENDAR_EVENT_ASSOCIATION_ID = '20202020-7c51-4000-8000-000000000009';

const JONY_SUBJECT = 'Marigold renewal terms';

const MESSAGES = [
  {
    messageId: JONY_MESSAGE_ID,
    messageThreadId: JONY_THREAD_ID,
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
    subject: JONY_SUBJECT,
    text: 'Marigold renewal body',
    receivedAt: 0,
    participantId: '20202020-7c51-4000-8000-000000000011',
    associationId: '20202020-7c51-4000-8000-000000000021',
  },
  {
    messageId: SHARED_PHIL_MESSAGE_ID,
    messageThreadId: SHARED_THREAD_ID,
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.PHIL,
    subject: 'Marigold shared thread',
    text: 'Marigold shared body from Phil',
    receivedAt: 0,
    participantId: '20202020-7c51-4000-8000-000000000012',
    associationId: '20202020-7c51-4000-8000-000000000022',
  },
  {
    messageId: SHARED_JONY_MESSAGE_ID,
    messageThreadId: SHARED_THREAD_ID,
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
    subject: 'Marigold shared thread',
    text: 'Marigold shared reply from Jony',
    receivedAt: 60_000,
    participantId: '20202020-7c51-4000-8000-000000000013',
    associationId: '20202020-7c51-4000-8000-000000000023',
  },
];

const THREAD_TARGETS = [
  { id: '20202020-7c51-4000-8000-000000000031', threadId: JONY_THREAD_ID },
  { id: '20202020-7c51-4000-8000-000000000032', threadId: SHARED_THREAD_ID },
];

const createRecord = async ({
  objectMetadataSingularName,
  data,
}: {
  objectMetadataSingularName: string;
  data: object;
}) => {
  const response = await makeGraphqlApiRequest(
    createOneOperationFactory({
      objectMetadataSingularName,
      gqlFields: 'id',
      data,
    }),
  );

  expect(response.body.errors).toBeUndefined();
};

const destroyRecord = ({
  objectMetadataSingularName,
  recordId,
}: {
  objectMetadataSingularName: string;
  recordId: string;
}) =>
  makeGraphqlApiRequest(
    destroyOneOperationFactory({
      objectMetadataSingularName,
      gqlFields: 'id',
      recordId,
    }),
  );

const setJonyMessageChannelVisibility = (
  visibility: MessageChannelVisibility,
) =>
  updateMessageChannelVisibility({
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
    visibility,
  });

const setJonyCalendarChannelVisibility = async (
  visibility: CalendarChannelVisibility,
) => {
  await getCoreRepository<CalendarChannelEntity>(CalendarChannelEntity).update(
    { id: CALENDAR_CHANNEL_DATA_SEED_IDS.JONY },
    { visibility },
  );
  await syncChannelVisibilityRules();
  await waitForAllJobsToFinish();
};

const requestTimelineThreads = async (token: string) => {
  const response = await makeGraphqlApiRequest(
    {
      query: GET_TIMELINE_THREADS_WITH_VISIBILITY_QUERY,
      variables: {
        objectNameSingular: 'company',
        recordId: COMPANY_ID,
        page: 1,
        pageSize: 10,
      },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.getTimelineThreadsFromObjectRecord;
};

const searchRecordTimelineThreadIds = async (token: string) => {
  const response = await makeGraphqlApiRequest(
    {
      query: SEARCH_RECORD_TIMELINE_THREAD_IDS_QUERY,
      variables: {
        objectNameSingular: 'company',
        recordId: COMPANY_ID,
        searchInput: JONY_SUBJECT,
      },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.searchTimelineThreads.recordTimelineThreads.map(
    ({ id }: { id: string }) => id,
  );
};

const requestTimelineCalendarEvents = async (token: string) => {
  const response = await makeGraphqlApiRequest(
    {
      query: GET_TIMELINE_CALENDAR_EVENTS_WITH_VISIBILITY_QUERY,
      variables: {
        objectNameSingular: 'company',
        recordId: COMPANY_ID,
        page: 1,
        pageSize: 10,
      },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.getTimelineCalendarEventsFromObjectRecord;
};

const findThread = (
  timeline: { timelineThreads: { id: string }[] },
  threadId: string,
) => timeline.timelineThreads.find(({ id }) => id === threadId);

describe('timeline channel visibility through record-level permissions (integration)', () => {
  beforeAll(async () => {
    await grantRoleWideAccessToChannelObjects();
    await createRecord({
      objectMetadataSingularName: 'company',
      data: {
        id: COMPANY_ID,
        name: 'Marigold Timeline Company',
      },
    });

    for (const threadId of [JONY_THREAD_ID, SHARED_THREAD_ID]) {
      await createRecord({
        objectMetadataSingularName: 'messageThread',
        data: { id: threadId },
      });
    }

    for (const message of MESSAGES) {
      await createRecord({
        objectMetadataSingularName: 'message',
        data: {
          id: message.messageId,
          messageThreadId: message.messageThreadId,
          subject: message.subject,
          text: message.text,
          receivedAt: new Date(Date.now() + message.receivedAt).toISOString(),
        },
      });
      await createRecord({
        objectMetadataSingularName: 'messageParticipant',
        data: {
          id: message.participantId,
          messageId: message.messageId,
          role: 'FROM',
          handle: 'marigold@example.com',
          displayName: 'Marigold Sender',
        },
      });
      await globalThis.testDataSource.query(
        `INSERT INTO "${WORKSPACE_SCHEMA}"."messageChannelMessageAssociation" ("id", "messageId", "messageChannelId", "messageExternalId", "messageThreadExternalId") VALUES ($1, $2, $3, $4, $5)`,
        [
          message.associationId,
          message.messageId,
          message.messageChannelId,
          `marigold-${message.messageId}`,
          `marigold-${message.messageThreadId}`,
        ],
      );
    }

    for (const { id, threadId } of THREAD_TARGETS) {
      await createRecord({
        objectMetadataSingularName: 'messageThreadTarget',
        data: {
          id,
          messageThreadId: threadId,
          targetCompanyId: COMPANY_ID,
        },
      });
    }

    await createRecord({
      objectMetadataSingularName: 'calendarEvent',
      data: {
        id: CALENDAR_EVENT_ID,
        title: 'Marigold quarterly review',
        isFullDay: false,
        startsAt: new Date().toISOString(),
        endsAt: new Date(Date.now() + 60_000).toISOString(),
      },
    });
    await createRecord({
      objectMetadataSingularName: 'calendarEventTarget',
      data: {
        id: CALENDAR_EVENT_TARGET_ID,
        calendarEventId: CALENDAR_EVENT_ID,
        targetCompanyId: COMPANY_ID,
      },
    });
    await globalThis.testDataSource.query(
      `INSERT INTO "${WORKSPACE_SCHEMA}"."calendarChannelEventAssociation" ("id", "calendarEventId", "calendarChannelId", "eventExternalId") VALUES ($1, $2, $3, $4)`,
      [
        CALENDAR_EVENT_ASSOCIATION_ID,
        CALENDAR_EVENT_ID,
        CALENDAR_CHANNEL_DATA_SEED_IDS.JONY,
        `marigold-${CALENDAR_EVENT_ID}`,
      ],
    );

    await revokeRoleWideAccessToChannelObjects();
    await syncChannelVisibilityRules();
    await waitForAllJobsToFinish();
  });

  afterAll(async () => {
    await setJonyMessageChannelVisibility(
      MessageChannelVisibility.SHARE_EVERYTHING,
    );
    await setJonyCalendarChannelVisibility(
      CalendarChannelVisibility.SHARE_EVERYTHING,
    );
    await grantRoleWideAccessToChannelObjects();

    await globalThis.testDataSource.query(
      `DELETE FROM "${WORKSPACE_SCHEMA}"."messageChannelMessageAssociation" WHERE id = ANY($1)`,
      [MESSAGES.map(({ associationId }) => associationId)],
    );
    await globalThis.testDataSource.query(
      `DELETE FROM "${WORKSPACE_SCHEMA}"."calendarChannelEventAssociation" WHERE id = $1`,
      [CALENDAR_EVENT_ASSOCIATION_ID],
    );

    await destroyRecord({
      objectMetadataSingularName: 'calendarEventTarget',
      recordId: CALENDAR_EVENT_TARGET_ID,
    });
    await destroyRecord({
      objectMetadataSingularName: 'calendarEvent',
      recordId: CALENDAR_EVENT_ID,
    });

    for (const { id } of THREAD_TARGETS) {
      await destroyRecord({
        objectMetadataSingularName: 'messageThreadTarget',
        recordId: id,
      });
    }

    for (const message of MESSAGES) {
      await destroyRecord({
        objectMetadataSingularName: 'messageParticipant',
        recordId: message.participantId,
      });
      await destroyRecord({
        objectMetadataSingularName: 'message',
        recordId: message.messageId,
      });
    }

    for (const threadId of [JONY_THREAD_ID, SHARED_THREAD_ID]) {
      await destroyRecord({
        objectMetadataSingularName: 'messageThread',
        recordId: threadId,
      });
    }

    await destroyRecord({
      objectMetadataSingularName: 'company',
      recordId: COMPANY_ID,
    });
    await revokeRoleWideAccessToChannelObjects();
  });

  it('shows every field of a shared channel to another member', async () => {
    await setJonyMessageChannelVisibility(
      MessageChannelVisibility.SHARE_EVERYTHING,
    );

    const timeline = await requestTimelineThreads(
      APPLE_PHIL_GUEST_ACCESS_TOKEN,
    );

    expect(timeline.totalNumberOfThreads).toBe(2);
    expect(findThread(timeline, JONY_THREAD_ID)).toEqual({
      id: JONY_THREAD_ID,
      subject: JONY_SUBJECT,
      lastMessageBody: 'Marigold renewal body',
      numberOfMessagesInThread: 1,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });
  });

  it('hides the subject and body of a metadata channel from another member', async () => {
    await setJonyMessageChannelVisibility(MessageChannelVisibility.METADATA);

    const timeline = await requestTimelineThreads(
      APPLE_PHIL_GUEST_ACCESS_TOKEN,
    );

    expect(findThread(timeline, JONY_THREAD_ID)).toEqual({
      id: JONY_THREAD_ID,
      subject: RESTRICTED,
      lastMessageBody: RESTRICTED,
      numberOfMessagesInThread: 1,
      visibility: MessageChannelVisibility.METADATA,
    });
  });

  it('shows every field of a metadata channel to its owner', async () => {
    await setJonyMessageChannelVisibility(MessageChannelVisibility.METADATA);

    const timeline = await requestTimelineThreads(
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(findThread(timeline, JONY_THREAD_ID)).toMatchObject({
      subject: JONY_SUBJECT,
      lastMessageBody: 'Marigold renewal body',
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });
  });

  it('does not match a subject another member cannot read', async () => {
    await setJonyMessageChannelVisibility(MessageChannelVisibility.METADATA);

    expect(
      await searchRecordTimelineThreadIds(APPLE_PHIL_GUEST_ACCESS_TOKEN),
    ).toEqual([]);
    expect(
      await searchRecordTimelineThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toEqual([JONY_THREAD_ID]);
  });

  it('drops a NONE channel from another member and keeps only their readable messages of a shared thread', async () => {
    await setJonyMessageChannelVisibility(MessageChannelVisibility.NONE);

    expect(await requestTimelineThreads(APPLE_PHIL_GUEST_ACCESS_TOKEN)).toEqual(
      {
        totalNumberOfThreads: 1,
        timelineThreads: [
          {
            id: SHARED_THREAD_ID,
            subject: 'Marigold shared thread',
            lastMessageBody: 'Marigold shared body from Phil',
            numberOfMessagesInThread: 1,
            visibility: MessageChannelVisibility.SHARE_EVERYTHING,
          },
        ],
      },
    );

    const ownerTimeline = await requestTimelineThreads(
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(ownerTimeline.totalNumberOfThreads).toBe(2);
    expect(findThread(ownerTimeline, SHARED_THREAD_ID)).toMatchObject({
      lastMessageBody: 'Marigold shared reply from Jony',
      numberOfMessagesInThread: 2,
    });
  });

  it('hides the title of a metadata calendar from another member and drops a NONE calendar', async () => {
    await setJonyCalendarChannelVisibility(CalendarChannelVisibility.METADATA);

    expect(
      (await requestTimelineCalendarEvents(APPLE_PHIL_GUEST_ACCESS_TOKEN))
        .timelineCalendarEvents,
    ).toEqual([
      {
        id: CALENDAR_EVENT_ID,
        title: RESTRICTED,
        visibility: CalendarChannelVisibility.METADATA,
      },
    ]);
    expect(
      (await requestTimelineCalendarEvents(APPLE_JONY_MEMBER_ACCESS_TOKEN))
        .timelineCalendarEvents,
    ).toEqual([
      {
        id: CALENDAR_EVENT_ID,
        title: 'Marigold quarterly review',
        visibility: CalendarChannelVisibility.SHARE_EVERYTHING,
      },
    ]);

    await setJonyCalendarChannelVisibility(CalendarChannelVisibility.NONE);

    expect(
      await requestTimelineCalendarEvents(APPLE_PHIL_GUEST_ACCESS_TOKEN),
    ).toEqual({ totalNumberOfCalendarEvents: 0, timelineCalendarEvents: [] });
  });

  const runAsPhilWithCustomRole = async <TResult>({
    label,
    restrictRole,
    run,
  }: {
    label: string;
    restrictRole: (roleId: string) => Promise<unknown>;
    run: () => Promise<TResult>;
  }): Promise<TResult> => {
    const guestRoleId = (await findOneRoleByLabel({ label: 'Guest' })).id;
    const { data } = await createOneRole({
      expectToFail: false,
      input: {
        label,
        canUpdateAllSettings: false,
        canAccessAllTools: false,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
      },
    });
    const customRoleId = data.createOneRole.id;
    const assignRoleToPhil = (roleId: string) =>
      updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
          roleId,
        },
      });

    try {
      await restrictRole(customRoleId);
      await assignRoleToPhil(customRoleId);
      await waitForAllJobsToFinish();

      return await run();
    } finally {
      try {
        await assignRoleToPhil(guestRoleId);
      } finally {
        await deleteOneRole({
          expectToFail: false,
          input: { idToDelete: customRoleId },
        });
      }
    }
  };

  it('keeps the timelines of a member whose role cannot read people', async () => {
    const { threadTimeline, calendarTimeline } = await runAsPhilWithCustomRole({
      label: 'Timeline without person read',
      restrictRole: async (roleId) =>
        upsertObjectPermissions({
          expectToFail: false,
          input: {
            roleId,
            objectPermissions: [
              {
                objectMetadataId: await findObjectMetadataIdByName('person'),
                canReadObjectRecords: false,
                canUpdateObjectRecords: false,
                canSoftDeleteObjectRecords: false,
                canDestroyObjectRecords: false,
              },
            ],
          },
        }),
      run: async () => ({
        threadTimeline: await requestTimelineThreads(
          APPLE_PHIL_GUEST_ACCESS_TOKEN,
        ),
        calendarTimeline: await requestTimelineCalendarEvents(
          APPLE_PHIL_GUEST_ACCESS_TOKEN,
        ),
      }),
    });

    expect(threadTimeline.totalNumberOfThreads).toBe(2);
    expect(calendarTimeline.timelineCalendarEvents).toEqual([
      expect.objectContaining({ id: CALENDAR_EVENT_ID }),
    ]);
  });

  it('shows the restricted placeholder for a field the member role cannot read', async () => {
    const { threadTimeline, calendarTimeline } = await runAsPhilWithCustomRole({
      label: 'Timeline without message text read',
      restrictRole: async (roleId) => {
        const messageObjectMetadataId =
          await findObjectMetadataIdByName('message');
        const calendarEventObjectMetadataId =
          await findObjectMetadataIdByName('calendarEvent');

        return upsertFieldPermissions({
          expectToFail: false,
          input: {
            roleId,
            fieldPermissions: [
              {
                objectMetadataId: messageObjectMetadataId,
                fieldMetadataId: await findFieldMetadataIdByName({
                  objectMetadataId: messageObjectMetadataId,
                  fieldName: 'text',
                }),
                canReadFieldValue: false,
              },
              {
                objectMetadataId: calendarEventObjectMetadataId,
                fieldMetadataId: await findFieldMetadataIdByName({
                  objectMetadataId: calendarEventObjectMetadataId,
                  fieldName: 'title',
                }),
                canReadFieldValue: false,
              },
            ],
          },
        });
      },
      run: async () => ({
        threadTimeline: await requestTimelineThreads(
          APPLE_PHIL_GUEST_ACCESS_TOKEN,
        ),
        calendarTimeline: await requestTimelineCalendarEvents(
          APPLE_PHIL_GUEST_ACCESS_TOKEN,
        ),
      }),
    });

    expect(findThread(threadTimeline, JONY_THREAD_ID)).toMatchObject({
      subject: JONY_SUBJECT,
      lastMessageBody: RESTRICTED,
      visibility: MessageChannelVisibility.SUBJECT,
    });
    expect(calendarTimeline.timelineCalendarEvents).toEqual([
      {
        id: CALENDAR_EVENT_ID,
        title: RESTRICTED,
        visibility: CalendarChannelVisibility.METADATA,
      },
    ]);
  });
});
