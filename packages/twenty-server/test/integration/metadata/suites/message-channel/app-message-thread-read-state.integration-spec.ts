import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import {
  type ApplicationWithAppConnection,
  cleanupApplicationWithAppConnection,
  setupApplicationWithAppConnection,
} from 'test/integration/metadata/suites/connection-provider/utils/setup-application-with-app-connection.util';
import { createAppMessageChannel } from 'test/integration/metadata/suites/message-channel/utils/create-app-message-channel.util';
import { deleteAppMessages } from 'test/integration/metadata/suites/message-channel/utils/delete-app-messages.util';
import { findMessageReadStatesByExternalId } from 'test/integration/metadata/suites/message-channel/utils/find-message-read-states-by-external-id.util';
import { findTimelineThreadReadState } from 'test/integration/metadata/suites/message-channel/utils/find-timeline-thread-read-state.util';
import { ingestAppMessages } from 'test/integration/metadata/suites/message-channel/utils/ingest-app-messages.util';
import { markMessageThreadAsRead } from 'test/integration/metadata/suites/message-channel/utils/mark-message-thread-as-read.util';
import { setAppMessageThreadReadState } from 'test/integration/metadata/suites/message-channel/utils/set-app-message-thread-read-state.util';
import {
  MessageChannelVisibility,
  MessageParticipantRole,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

const THREAD_EXTERNAL_ID = `read-state-thread-${v4()}`;
const COUNTERPART_HANDLE = 'counterpart';

type MessageToIngest = {
  externalId: string;
  senderHandle: string;
  receivedAt: string;
  isRead?: boolean;
};

describe('app message thread read state (e2e)', () => {
  let appConnection: ApplicationWithAppConnection;
  let messageChannelId: string;
  let messageThreadId: string;
  const counterpartPersonId = v4();

  const ingest = (messages: MessageToIngest[]) =>
    ingestAppMessages({
      applicationToken: appConnection.applicationToken,
      messageChannelId,
      messages: messages.map(
        ({ externalId, senderHandle, receivedAt, isRead }) => ({
          externalId,
          threadExternalId: THREAD_EXTERNAL_ID,
          text: externalId,
          receivedAt,
          isRead,
          participants: [
            {
              role: MessageParticipantRole.FROM,
              handle: senderHandle,
              ...(senderHandle === COUNTERPART_HANDLE
                ? { personId: counterpartPersonId }
                : {}),
            },
          ],
        }),
      ),
    });

  const setThreadReadState = (isRead: boolean) =>
    setAppMessageThreadReadState({
      applicationToken: appConnection.applicationToken,
      messageChannelId,
      threadExternalId: THREAD_EXTERNAL_ID,
      isRead,
    });

  const isThreadReadOnTimeline = (token?: string) =>
    findTimelineThreadReadState({
      personId: counterpartPersonId,
      messageThreadId,
      token,
    });

  const findReadStates = () =>
    findMessageReadStatesByExternalId(messageChannelId);

  beforeAll(async () => {
    const createPersonResponse = await createOneOperation({
      objectMetadataSingularName: 'person',
      input: { id: counterpartPersonId, name: { firstName: 'Counterpart' } },
    });

    expect(createPersonResponse.errors).toBeUndefined();

    appConnection = await setupApplicationWithAppConnection({
      name: 'App message thread read state',
    });

    messageChannelId = await createAppMessageChannel({
      applicationToken: appConnection.applicationToken,
      connectedAccountId: appConnection.connectedAccountId,
      handle: appConnection.connectedAccountHandle,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });
  }, 180000);

  afterAll(async () => {
    await deleteAppMessages(appConnection.applicationId);
    await makeGraphqlApiRequest(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'person',
        recordId: counterpartPersonId,
        gqlFields: 'id',
      }),
    );
    await cleanupApplicationWithAppConnection(appConnection);
  });

  it('stores the read state sent on ingestion and defaults to read', async () => {
    const [ingestedMessage] = await ingest([
      {
        externalId: 'incoming-read',
        senderHandle: COUNTERPART_HANDLE,
        receivedAt: '2026-10-20T10:00:00.000Z',
        isRead: true,
      },
      {
        externalId: 'outgoing',
        senderHandle: appConnection.connectedAccountHandle,
        receivedAt: '2026-10-20T10:01:00.000Z',
      },
      {
        externalId: 'incoming-unread',
        senderHandle: COUNTERPART_HANDLE,
        receivedAt: '2026-10-20T10:02:00.000Z',
        isRead: false,
      },
    ]);

    messageThreadId = ingestedMessage.messageThreadId;

    expect(await findReadStates()).toEqual({
      'incoming-read': true,
      outgoing: true,
      'incoming-unread': false,
    });
  });

  it('shows the thread unread on the timeline to the channel owner only', async () => {
    expect(await isThreadReadOnTimeline()).toBe(false);
    expect(await isThreadReadOnTimeline(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toBe(
      true,
    );
  });

  it('keeps the stored read state when a message is ingested again', async () => {
    await ingest([
      {
        externalId: 'incoming-unread',
        senderHandle: COUNTERPART_HANDLE,
        receivedAt: '2026-10-20T10:02:00.000Z',
        isRead: true,
      },
    ]);

    expect((await findReadStates())['incoming-unread']).toBe(false);
  });

  it('marks every message of the thread read', async () => {
    expect(await setThreadReadState(true)).toBe(1);
    expect(await setThreadReadState(true)).toBe(0);

    expect(Object.values(await findReadStates())).toEqual([true, true, true]);
  });

  it('marks only the latest incoming message unread', async () => {
    expect(await setThreadReadState(false)).toBe(1);

    expect(await findReadStates()).toEqual({
      'incoming-read': true,
      outgoing: true,
      'incoming-unread': false,
    });
  });

  it('lets the channel owner mark the thread read from Twenty', async () => {
    expect(await markMessageThreadAsRead({ messageThreadId })).toBe(true);
    expect((await findReadStates())['incoming-unread']).toBe(true);
    expect(await isThreadReadOnTimeline()).toBe(true);
  });

  it('leaves the owner read state untouched when another member opens the thread', async () => {
    await setThreadReadState(false);

    await markMessageThreadAsRead({
      messageThreadId,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect((await findReadStates())['incoming-unread']).toBe(false);
  });
});
