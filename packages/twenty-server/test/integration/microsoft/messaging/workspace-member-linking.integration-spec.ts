import { randomUUID } from 'node:crypto';

import { ConnectedAccountProvider } from 'twenty-shared/types';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { setupMicrosoftMock } from 'test/integration/microsoft/mocks/setup-microsoft-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';

const HANDLE = `side-${randomUUID()}@outlook-side.com`;
const ALIAS = `alias-${randomUUID()}@outlook-side.com`;
const OUTSIDER = `outsider-${randomUUID()}@outlook-side.com`;

describe('Linking participants to workspace members on Microsoft connect (integration)', () => {
  setupMicrosoftMock({ handle: HANDLE, aliases: [ALIAS] });

  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;

  afterAll(async () => {
    await channel?.cleanup();
  });

  it('links earlier mail from the address and its aliases', async () => {
    for (const handle of [HANDLE, ALIAS, OUTSIDER]) {
      const response = await makeGraphqlApiRequest(
        createOneOperationFactory({
          objectMetadataSingularName: 'messageParticipant',
          gqlFields: 'id',
          data: { handle, role: 'FROM' },
        }),
      );

      expect(response.body.errors).toBeUndefined();
    }

    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.MICROSOFT,
      handle: HANDLE,
    });

    const participants = await findRecordNodesByFilter<{
      handle: string;
      workspaceMemberId: string | null;
    }>(
      'messageParticipant',
      'messageParticipants',
      'handle workspaceMemberId',
      { handle: { in: [HANDLE, ALIAS, OUTSIDER] } },
    );

    expect(
      Object.fromEntries(
        participants.map(({ handle, workspaceMemberId }) => [
          handle,
          workspaceMemberId,
        ]),
      ),
    ).toEqual({
      [HANDLE]: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      [ALIAS]: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      [OUTSIDER]: null,
    });
  }, 60000);
});
