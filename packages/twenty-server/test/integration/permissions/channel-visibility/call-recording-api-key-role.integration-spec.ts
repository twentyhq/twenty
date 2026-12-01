import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { findCalendarEventIdOfChannel } from 'test/integration/permissions/channel-visibility/utils/find-calendar-event-id-of-channel.util';
import { syncChannelVisibilityRules } from 'test/integration/permissions/channel-visibility/utils/sync-channel-visibility-rules.util';
import {
  type ApiKeyWithObjectRecordGrants,
  createApiKeyWithObjectRecordGrants,
} from 'test/integration/permissions/utils/create-api-key-with-object-record-grants.util';
import { deleteApiKeysWithObjectRecordGrants } from 'test/integration/permissions/utils/delete-api-keys-with-object-record-grants.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import {
  grantRoleWideAccessToChannelObjects,
  revokeRoleWideAccessToChannelObjects,
} from 'test/integration/utils/role-wide-access-to-channel-objects.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { CALENDAR_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/calendar-channel-seed-ids.constant';

const RLS_CONSTRAINTS_NOT_SATISFIED =
  'Record does not satisfy row-level security constraints of your current role';
const UPDATED_RLS_CONSTRAINTS_NOT_SATISFIED =
  'Updated record does not satisfy row-level security constraints of your current role';
const RELATION_TARGET_NOT_READABLE =
  'Relation target record is not readable by your current role';

const createCallRecording = ({
  data,
  token,
}: {
  data: Record<string, unknown>;
  token: string;
}) =>
  makeGraphqlApiRequest(
    createOneOperationFactory({
      objectMetadataSingularName: 'callRecording',
      gqlFields: 'id calendarEventId',
      data,
    }),
    token,
  );

const linkCallRecordingToCalendarEvent = ({
  callRecordingId,
  calendarEventId,
  token,
}: {
  callRecordingId: string;
  calendarEventId: string;
  token: string;
}) =>
  makeGraphqlApiRequest(
    updateOneOperationFactory({
      objectMetadataSingularName: 'callRecording',
      gqlFields: 'id calendarEventId',
      recordId: callRecordingId,
      data: { calendarEventId },
    }),
    token,
  );

const findCallRecording = ({
  callRecordingId,
  token,
}: {
  callRecordingId: string;
  token: string;
}) =>
  makeGraphqlApiRequest(
    findOneOperationFactory({
      objectMetadataSingularName: 'callRecording',
      gqlFields: 'id calendarEventId',
      filter: { id: { eq: callRecordingId } },
    }),
    token,
  );

const findCalendarEvent = ({
  calendarEventId,
  token,
}: {
  calendarEventId: string;
  token: string;
}) =>
  makeGraphqlApiRequest(
    findOneOperationFactory({
      objectMetadataSingularName: 'calendarEvent',
      gqlFields: 'id title',
      filter: { id: { eq: calendarEventId } },
    }),
    token,
  );

const createApiKeyOnApiKeyOnlyRole = async ({
  canReadCalendarEvents,
}: {
  canReadCalendarEvents: boolean;
}): Promise<ApiKeyWithObjectRecordGrants> => {
  const apiKey = await createApiKeyWithObjectRecordGrants({});

  await upsertObjectPermissions({
    expectToFail: false,
    input: {
      roleId: apiKey.roleId,
      objectPermissions: [
        {
          objectMetadataId: await findObjectMetadataIdByName('callRecording'),
          canReadObjectRecords: true,
          canUpdateObjectRecords: true,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
        {
          objectMetadataId: await findObjectMetadataIdByName('calendarEvent'),
          canReadObjectRecords: canReadCalendarEvents,
          canUpdateObjectRecords: false,
          canSoftDeleteObjectRecords: false,
          canDestroyObjectRecords: false,
        },
      ],
    },
  });

  return apiKey;
};

describe('call recordings linked to a calendar event through an API key under channel visibility (integration)', () => {
  let sharedCalendarEventId: string;
  let otherMemberMetadataCalendarEventId: string;
  let callRecordingOfOtherMemberMetadataEventId: string;
  let apiKeyReadingCalendarEvents: ApiKeyWithObjectRecordGrants;
  let apiKeyNotReadingCalendarEvents: ApiKeyWithObjectRecordGrants;
  const createdCallRecordingIds: string[] = [];

  const createCallRecordingOrThrow = async ({
    data,
    token,
  }: {
    data: Record<string, unknown>;
    token: string;
  }): Promise<string> => {
    const response = await createCallRecording({ data, token });

    expect(response.body.errors).toBeUndefined();

    const callRecordingId: string = response.body.data.createCallRecording.id;

    createdCallRecordingIds.push(callRecordingId);

    return callRecordingId;
  };

  beforeAll(async () => {
    await grantRoleWideAccessToChannelObjects();

    sharedCalendarEventId = await findCalendarEventIdOfChannel(
      CALENDAR_CHANNEL_DATA_SEED_IDS.JONY,
    );
    otherMemberMetadataCalendarEventId = await findCalendarEventIdOfChannel(
      CALENDAR_CHANNEL_DATA_SEED_IDS.TIM,
    );
    callRecordingOfOtherMemberMetadataEventId =
      await createCallRecordingOrThrow({
        data: {
          title: 'Call recording of a metadata event of a member',
          calendarEventId: otherMemberMetadataCalendarEventId,
        },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

    await revokeRoleWideAccessToChannelObjects();
    await syncChannelVisibilityRules();
    await waitForAllJobsToFinish();

    apiKeyReadingCalendarEvents = await createApiKeyOnApiKeyOnlyRole({
      canReadCalendarEvents: true,
    });
    apiKeyNotReadingCalendarEvents = await createApiKeyOnApiKeyOnlyRole({
      canReadCalendarEvents: false,
    });
  });

  afterAll(async () => {
    await deleteApiKeysWithObjectRecordGrants([
      apiKeyReadingCalendarEvents,
      apiKeyNotReadingCalendarEvents,
    ]);
    await grantRoleWideAccessToChannelObjects();

    for (const callRecordingId of createdCallRecordingIds) {
      const response = await makeGraphqlApiRequest(
        destroyOneOperationFactory({
          objectMetadataSingularName: 'callRecording',
          gqlFields: 'id',
          recordId: callRecordingId,
        }),
      );

      expect(response.body.errors).toBeUndefined();
    }

    await waitForAllJobsToFinish();
    await revokeRoleWideAccessToChannelObjects();
  });

  it('rejects an Admin API key linking a call recording to an event of a calendar sharing everything, though it reads the event', async () => {
    const calendarEventResponse = await findCalendarEvent({
      calendarEventId: sharedCalendarEventId,
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(calendarEventResponse.body.errors).toBeUndefined();
    expect(calendarEventResponse.body.data.calendarEvent.id).toBe(
      sharedCalendarEventId,
    );

    const linkedCreateResponse = await createCallRecording({
      data: {
        title: 'Admin API key recording of a shared event',
        calendarEventId: sharedCalendarEventId,
      },
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(linkedCreateResponse.body.errors?.[0]?.message).toBe(
      RLS_CONSTRAINTS_NOT_SATISFIED,
    );

    const standaloneCallRecordingId = await createCallRecordingOrThrow({
      data: { title: 'Admin API key recording without event' },
      token: API_KEY_ACCESS_TOKEN,
    });

    const linkResponse = await linkCallRecordingToCalendarEvent({
      callRecordingId: standaloneCallRecordingId,
      calendarEventId: sharedCalendarEventId,
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(linkResponse.body.errors?.[0]?.message).toBe(
      UPDATED_RLS_CONSTRAINTS_NOT_SATISFIED,
    );
  });

  it('lets an API key on an API key only role create, read and link call recordings of an event', async () => {
    const { token } = apiKeyReadingCalendarEvents;

    const linkedCallRecordingId = await createCallRecordingOrThrow({
      data: {
        title: 'Integration recording of a shared event',
        calendarEventId: sharedCalendarEventId,
      },
      token,
    });

    const findResponse = await findCallRecording({
      callRecordingId: linkedCallRecordingId,
      token,
    });

    expect(findResponse.body.errors).toBeUndefined();
    expect(findResponse.body.data.callRecording.calendarEventId).toBe(
      sharedCalendarEventId,
    );

    const standaloneCallRecordingId = await createCallRecordingOrThrow({
      data: { title: 'Integration recording linked after creation' },
      token,
    });

    const linkResponse = await linkCallRecordingToCalendarEvent({
      callRecordingId: standaloneCallRecordingId,
      calendarEventId: sharedCalendarEventId,
      token,
    });

    expect(linkResponse.body.errors).toBeUndefined();
    expect(linkResponse.body.data.updateCallRecording.calendarEventId).toBe(
      sharedCalendarEventId,
    );
  });

  it('keeps an API key only role linking call recordings once channel visibility is enforced on API keys, while the Admin API key loses the event', async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_CHANNEL_VISIBILITY_ENFORCED_ON_API_KEYS,
      value: true,
      expectToFail: false,
    });

    try {
      await waitForAllJobsToFinish();

      await createCallRecordingOrThrow({
        data: {
          title: 'Integration recording once API keys are enforced',
          calendarEventId: sharedCalendarEventId,
        },
        token: apiKeyReadingCalendarEvents.token,
      });

      const adminApiKeyCalendarEventResponse = await findCalendarEvent({
        calendarEventId: sharedCalendarEventId,
        token: API_KEY_ACCESS_TOKEN,
      });

      expect(
        adminApiKeyCalendarEventResponse.body.data?.calendarEvent ?? null,
      ).toBeNull();
    } finally {
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_CHANNEL_VISIBILITY_ENFORCED_ON_API_KEYS,
        value: false,
        expectToFail: false,
      });
      await waitForAllJobsToFinish();
    }
  });

  it('rejects the link when the API key only role cannot read calendar events', async () => {
    const response = await createCallRecording({
      data: {
        title: 'Integration recording without calendar event access',
        calendarEventId: sharedCalendarEventId,
      },
      token: apiKeyNotReadingCalendarEvents.token,
    });

    expect(response.body.errors?.[0]?.message).toBe(
      RELATION_TARGET_NOT_READABLE,
    );
  });

  it('lets an API key only role read the recording of an event on the metadata calendar of a member, with the event title masked', async () => {
    const { token } = apiKeyReadingCalendarEvents;

    const callRecordingResponse = await findCallRecording({
      callRecordingId: callRecordingOfOtherMemberMetadataEventId,
      token,
    });

    expect(callRecordingResponse.body.errors).toBeUndefined();
    expect(callRecordingResponse.body.data.callRecording.id).toBe(
      callRecordingOfOtherMemberMetadataEventId,
    );

    const calendarEventResponse = await findCalendarEvent({
      calendarEventId: otherMemberMetadataCalendarEventId,
      token,
    });

    expect(calendarEventResponse.body.errors).toBeUndefined();
    expect(calendarEventResponse.body.data.calendarEvent.title).toBe(
      FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
    );
  });
});
