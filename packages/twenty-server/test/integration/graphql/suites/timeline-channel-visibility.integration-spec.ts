import { type DocumentNode } from 'graphql';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { GET_TIMELINE_CALENDAR_EVENTS_WITH_VISIBILITY_QUERY } from 'test/integration/graphql/utils/get-timeline-calendar-events-with-visibility-query.constant';
import { GET_TIMELINE_THREADS_WITH_VISIBILITY_QUERY } from 'test/integration/graphql/utils/get-timeline-threads-with-visibility-query.constant';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { SEARCH_RECORD_TIMELINE_THREAD_IDS_QUERY } from 'test/integration/graphql/utils/search-record-timeline-thread-ids-query.constant';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { upsertFieldPermissions } from 'test/integration/metadata/suites/field-permission/utils/upsert-field-permissions.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { syncChannelVisibilityRules } from 'test/integration/permissions/channel-visibility/utils/sync-channel-visibility-rules.util';
import { updateMessageChannelVisibility } from 'test/integration/permissions/channel-visibility/utils/update-message-channel-visibility.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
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
const SHARED_THREAD_ID = '20202020-7c51-4000-8000-000000000003';
const CALENDAR_EVENT_ID = '20202020-7c51-4000-8000-000000000004';
const CALENDAR_EVENT_ASSOCIATION_ID = '20202020-7c51-4000-8000-000000000005';

const JONY_SUBJECT = 'Marigold renewal terms';

const MESSAGES = [
  {
    id: '20202020-7c51-4000-8000-000000000011',
    associationId: '20202020-7c51-4000-8000-000000000021',
    participantId: '20202020-7c51-4000-8000-000000000031',
    messageThreadId: JONY_THREAD_ID,
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
    subject: JONY_SUBJECT,
    text: 'Jony body',
    receivedAtOffset: 0,
  },
  {
    id: '20202020-7c51-4000-8000-000000000012',
    associationId: '20202020-7c51-4000-8000-000000000022',
    participantId: '20202020-7c51-4000-8000-000000000032',
    messageThreadId: SHARED_THREAD_ID,
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.PHIL,
    subject: 'Marigold shared thread',
    text: 'Phil body',
    receivedAtOffset: 0,
  },
  {
    id: '20202020-7c51-4000-8000-000000000013',
    associationId: '20202020-7c51-4000-8000-000000000023',
    participantId: '20202020-7c51-4000-8000-000000000033',
    messageThreadId: SHARED_THREAD_ID,
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
    subject: 'Marigold shared thread',
    text: 'Jony reply',
    receivedAtOffset: 60_000,
  },
];

const RECORDS: {
  objectMetadataSingularName: string;
  data: { id: string } & Record<string, unknown>;
}[] = [
  {
    objectMetadataSingularName: 'company',
    data: { id: COMPANY_ID, name: 'Marigold Company' },
  },
  ...[JONY_THREAD_ID, SHARED_THREAD_ID].flatMap((messageThreadId, index) => [
    {
      objectMetadataSingularName: 'messageThread',
      data: { id: messageThreadId },
    },
    {
      objectMetadataSingularName: 'messageThreadTarget',
      data: {
        id: `20202020-7c51-4000-8000-00000000004${index}`,
        messageThreadId,
        targetCompanyId: COMPANY_ID,
      },
    },
  ]),
  ...MESSAGES.flatMap((message) => [
    {
      objectMetadataSingularName: 'message',
      data: {
        id: message.id,
        messageThreadId: message.messageThreadId,
        subject: message.subject,
        text: message.text,
        receivedAt: new Date(
          Date.now() + message.receivedAtOffset,
        ).toISOString(),
      },
    },
    {
      objectMetadataSingularName: 'messageParticipant',
      data: {
        id: message.participantId,
        messageId: message.id,
        role: 'FROM',
        handle: 'marigold@example.com',
      },
    },
  ]),
  {
    objectMetadataSingularName: 'calendarEvent',
    data: {
      id: CALENDAR_EVENT_ID,
      title: 'Marigold review',
      isFullDay: false,
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + 60_000).toISOString(),
    },
  },
  {
    objectMetadataSingularName: 'calendarEventTarget',
    data: {
      id: '20202020-7c51-4000-8000-000000000050',
      calendarEventId: CALENDAR_EVENT_ID,
      targetCompanyId: COMPANY_ID,
    },
  },
];

const setJonyChannelsVisibility = async ({
  messageChannelVisibility,
  calendarChannelVisibility,
}: {
  messageChannelVisibility: MessageChannelVisibility;
  calendarChannelVisibility: CalendarChannelVisibility;
}) => {
  await getCoreRepository<CalendarChannelEntity>(CalendarChannelEntity).update(
    { id: CALENDAR_CHANNEL_DATA_SEED_IDS.JONY },
    { visibility: calendarChannelVisibility },
  );
  await updateMessageChannelVisibility({
    messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
    visibility: messageChannelVisibility,
  });
};

const queryCompanyTimeline = async ({
  query,
  resultField,
  token,
  variables = { page: 1, pageSize: 10 },
}: {
  query: DocumentNode;
  resultField: string;
  token: string;
  variables?: Record<string, unknown>;
}) => {
  const response = await makeGraphqlApiRequest(
    {
      query,
      variables: {
        objectNameSingular: 'company',
        recordId: COMPANY_ID,
        ...variables,
      },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data[resultField];
};

const queryThreads = (token: string) =>
  queryCompanyTimeline({
    query: GET_TIMELINE_THREADS_WITH_VISIBILITY_QUERY,
    resultField: 'getTimelineThreadsFromObjectRecord',
    token,
  });

const queryCalendarEvents = (token: string) =>
  queryCompanyTimeline({
    query: GET_TIMELINE_CALENDAR_EVENTS_WITH_VISIBILITY_QUERY,
    resultField: 'getTimelineCalendarEventsFromObjectRecord',
    token,
  });

describe('timeline channel visibility through record-level permissions (integration)', () => {
  beforeAll(async () => {
    await grantRoleWideAccessToChannelObjects();

    for (const { objectMetadataSingularName, data } of RECORDS) {
      const response = await makeGraphqlApiRequest(
        createOneOperationFactory({
          objectMetadataSingularName,
          gqlFields: 'id',
          data,
        }),
      );

      expect(response.body.errors).toBeUndefined();
    }

    for (const message of MESSAGES) {
      await globalThis.testDataSource.query(
        `INSERT INTO "${WORKSPACE_SCHEMA}"."messageChannelMessageAssociation" ("id", "messageId", "messageChannelId", "messageExternalId") VALUES ($1, $2, $3, $4)`,
        [
          message.associationId,
          message.id,
          message.messageChannelId,
          `marigold-${message.id}`,
        ],
      );
    }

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
    await setJonyChannelsVisibility({
      messageChannelVisibility: MessageChannelVisibility.SHARE_EVERYTHING,
      calendarChannelVisibility: CalendarChannelVisibility.SHARE_EVERYTHING,
    });
    await grantRoleWideAccessToChannelObjects();
    await globalThis.testDataSource.query(
      `DELETE FROM "${WORKSPACE_SCHEMA}"."messageChannelMessageAssociation" WHERE id = ANY($1)`,
      [MESSAGES.map(({ associationId }) => associationId)],
    );
    await globalThis.testDataSource.query(
      `DELETE FROM "${WORKSPACE_SCHEMA}"."calendarChannelEventAssociation" WHERE id = $1`,
      [CALENDAR_EVENT_ASSOCIATION_ID],
    );

    for (const { objectMetadataSingularName, data } of [...RECORDS].reverse()) {
      await makeGraphqlApiRequest(
        destroyOneOperationFactory({
          objectMetadataSingularName,
          gqlFields: 'id',
          recordId: data.id,
        }),
      );
    }

    await revokeRoleWideAccessToChannelObjects();
  });

  it('redacts a metadata channel for another member but not for its owner', async () => {
    await setJonyChannelsVisibility({
      messageChannelVisibility: MessageChannelVisibility.METADATA,
      calendarChannelVisibility: CalendarChannelVisibility.METADATA,
    });

    const [memberThreads, ownerThreads, memberEvents, ownerEvents] =
      await Promise.all([
        queryThreads(APPLE_PHIL_GUEST_ACCESS_TOKEN),
        queryThreads(APPLE_JONY_MEMBER_ACCESS_TOKEN),
        queryCalendarEvents(APPLE_PHIL_GUEST_ACCESS_TOKEN),
        queryCalendarEvents(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ]);

    expect(memberThreads.timelineThreads).toContainEqual({
      id: JONY_THREAD_ID,
      subject: RESTRICTED,
      lastMessageBody: RESTRICTED,
      numberOfMessagesInThread: 1,
      visibility: MessageChannelVisibility.METADATA,
    });
    expect(memberThreads.timelineThreads).toContainEqual({
      id: SHARED_THREAD_ID,
      subject: 'Marigold shared thread',
      lastMessageBody: 'Phil body',
      numberOfMessagesInThread: 2,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });
    expect(ownerThreads.timelineThreads).toContainEqual({
      id: JONY_THREAD_ID,
      subject: JONY_SUBJECT,
      lastMessageBody: 'Jony body',
      numberOfMessagesInThread: 1,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });
    expect(memberEvents.timelineCalendarEvents).toEqual([
      {
        id: CALENDAR_EVENT_ID,
        title: RESTRICTED,
        visibility: CalendarChannelVisibility.METADATA,
      },
    ]);
    expect(ownerEvents.timelineCalendarEvents).toEqual([
      {
        id: CALENDAR_EVENT_ID,
        title: 'Marigold review',
        visibility: CalendarChannelVisibility.SHARE_EVERYTHING,
      },
    ]);
  });

  it('does not match a subject another member cannot read', async () => {
    await setJonyChannelsVisibility({
      messageChannelVisibility: MessageChannelVisibility.METADATA,
      calendarChannelVisibility: CalendarChannelVisibility.METADATA,
    });

    const [memberSearch, ownerSearch] = await Promise.all(
      [APPLE_PHIL_GUEST_ACCESS_TOKEN, APPLE_JONY_MEMBER_ACCESS_TOKEN].map(
        (token) =>
          queryCompanyTimeline({
            query: SEARCH_RECORD_TIMELINE_THREAD_IDS_QUERY,
            resultField: 'searchTimelineThreads',
            token,
            variables: { searchInput: JONY_SUBJECT },
          }),
      ),
    );

    expect(memberSearch.recordTimelineThreads).toEqual([]);
    expect(ownerSearch.recordTimelineThreads).toEqual([{ id: JONY_THREAD_ID }]);
  });

  it('hides a NONE channel from another member, keeping their own messages of a shared thread', async () => {
    await setJonyChannelsVisibility({
      messageChannelVisibility: MessageChannelVisibility.NONE,
      calendarChannelVisibility: CalendarChannelVisibility.NONE,
    });

    const [memberThreads, ownerThreads, memberEvents] = await Promise.all([
      queryThreads(APPLE_PHIL_GUEST_ACCESS_TOKEN),
      queryThreads(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      queryCalendarEvents(APPLE_PHIL_GUEST_ACCESS_TOKEN),
    ]);

    expect(memberThreads).toEqual({
      totalNumberOfThreads: 1,
      timelineThreads: [
        {
          id: SHARED_THREAD_ID,
          subject: 'Marigold shared thread',
          lastMessageBody: 'Phil body',
          numberOfMessagesInThread: 1,
          visibility: MessageChannelVisibility.SHARE_EVERYTHING,
        },
      ],
    });
    expect(ownerThreads.totalNumberOfThreads).toBe(2);
    expect(ownerThreads.timelineThreads).toContainEqual(
      expect.objectContaining({
        id: SHARED_THREAD_ID,
        lastMessageBody: 'Jony reply',
        numberOfMessagesInThread: 2,
      }),
    );
    expect(memberEvents).toEqual({
      totalNumberOfCalendarEvents: 0,
      timelineCalendarEvents: [],
    });
  });

  it('shows a field the viewer role cannot read as restricted instead of failing', async () => {
    await setJonyChannelsVisibility({
      messageChannelVisibility: MessageChannelVisibility.SHARE_EVERYTHING,
      calendarChannelVisibility: CalendarChannelVisibility.SHARE_EVERYTHING,
    });

    const memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    const { data } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Timeline hidden message text',
        description: 'Timeline hidden message text',
        canReadAllObjectRecords: true,
      },
    });
    const roleId: string = data.createOneRole.id;
    const messageObjectMetadataId = await findObjectMetadataIdByName('message');

    try {
      await upsertFieldPermissions({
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
          ],
        },
      });
      await updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          roleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
      });

      const ownerThreads = await queryThreads(APPLE_JONY_MEMBER_ACCESS_TOKEN);

      expect(ownerThreads.timelineThreads).toContainEqual({
        id: JONY_THREAD_ID,
        subject: JONY_SUBJECT,
        lastMessageBody: RESTRICTED,
        numberOfMessagesInThread: 1,
        visibility: MessageChannelVisibility.SUBJECT,
      });
    } finally {
      await updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          roleId: memberRoleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
      });
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: roleId },
      });
    }
  });

  it('returns an empty timeline for a record the viewer cannot read', async () => {
    await setJonyChannelsVisibility({
      messageChannelVisibility: MessageChannelVisibility.SHARE_EVERYTHING,
      calendarChannelVisibility: CalendarChannelVisibility.SHARE_EVERYTHING,
    });

    const memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    const { data } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Timeline hidden company',
        description: 'Timeline hidden company',
        canReadAllObjectRecords: true,
      },
    });
    const roleId: string = data.createOneRole.id;

    try {
      await upsertObjectPermissions({
        expectToFail: false,
        input: {
          roleId,
          objectPermissions: [
            {
              objectMetadataId: await findObjectMetadataIdByName('company'),
              canReadObjectRecords: false,
            },
          ],
        },
      });
      await updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          roleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
      });

      const [threads, events, search] = await Promise.all([
        queryThreads(APPLE_JONY_MEMBER_ACCESS_TOKEN),
        queryCalendarEvents(APPLE_JONY_MEMBER_ACCESS_TOKEN),
        queryCompanyTimeline({
          query: SEARCH_RECORD_TIMELINE_THREAD_IDS_QUERY,
          resultField: 'searchTimelineThreads',
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
          variables: { searchInput: JONY_SUBJECT },
        }),
      ]);

      expect(threads).toEqual({ totalNumberOfThreads: 0, timelineThreads: [] });
      expect(events).toEqual({
        totalNumberOfCalendarEvents: 0,
        timelineCalendarEvents: [],
      });
      expect(search.recordTimelineThreads).toEqual([]);
    } finally {
      await updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          roleId: memberRoleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
      });
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: roleId },
      });
    }
  });
});
