import { gql } from 'graphql-tag';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  AGENT_CHAT_INBOX_NOTIFICATION_LEVEL,
  type AgentChatInboxNotificationLevel,
  type InboxAttentionPreferences,
} from 'twenty-shared/ai';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const PREFERENCES_FIELDS = `
  inboxAttentionPreferences {
    member { key badge push }
  }
`;

const SET_INBOX_ATTENTION_PREFERENCES = gql`
  mutation SetInboxAttentionPreferences(
    $input: SetInboxAttentionPreferencesInput!
  ) {
    setInboxAttentionPreferences(input: $input) {
      id
      ${PREFERENCES_FIELDS}
    }
  }
`;

const CURRENT_USER_WORKSPACE_PREFERENCES = gql`
  query CurrentUserWorkspacePreferences {
    currentUser {
      currentUserWorkspace {
        id
        ${PREFERENCES_FIELDS}
      }
    }
  }
`;

type PreferenceInput = {
  key: string;
  badge?: string | null;
  push?: boolean | null;
};

const setPreferences = (preferences: PreferenceInput[]) =>
  makeMetadataApiRequest(
    {
      query: SET_INBOX_ATTENTION_PREFERENCES,
      variables: { input: { preferences } },
    },
    APPLE_JANE_ADMIN_ACCESS_TOKEN,
  );

const setPreferencesOrThrow = async (preferences: PreferenceInput[]) => {
  const response = await setPreferences(preferences);

  assertGraphQLSuccessfulResponse(response);

  return response.body.data.setInboxAttentionPreferences
    .inboxAttentionPreferences;
};

const readPreferences = async () => {
  const response = await makeMetadataApiRequest(
    { query: CURRENT_USER_WORKSPACE_PREFERENCES },
    APPLE_JANE_ADMIN_ACCESS_TOKEN,
  );

  assertGraphQLSuccessfulResponse(response);

  return response.body.data.currentUser.currentUserWorkspace
    .inboxAttentionPreferences;
};

const findStoredUserWorkspace = () =>
  getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity).findOneByOrFail({
    id: USER_WORKSPACE_DATA_SEED_IDS.JANE,
  });

const storeUserWorkspaceSettings = ({
  inboxNotificationLevel = AGENT_CHAT_INBOX_NOTIFICATION_LEVEL.ALL_FOLLOWED,
  inboxAttentionPreferences = {},
}: {
  inboxNotificationLevel?: AgentChatInboxNotificationLevel;
  inboxAttentionPreferences?: InboxAttentionPreferences;
}) =>
  getCoreRepository<UserWorkspaceEntity>(UserWorkspaceEntity).update(
    { id: USER_WORKSPACE_DATA_SEED_IDS.JANE },
    { inboxNotificationLevel, inboxAttentionPreferences },
  );

describe('inbox attention preferences (integration)', () => {
  afterEach(async () => {
    await storeUserWorkspaceSettings({});
  });

  it('should save member preferences and read them through currentUserWorkspace', async () => {
    const preferences = await setPreferencesOrThrow([
      { key: 'FOLLOWED', badge: null, push: null },
      { key: 'ASSIGNED_INPUT', badge: 'GRAY' },
      { key: 'MENTION', push: false },
    ]);

    const expectedPreferences = {
      member: [
        { key: 'MENTION', badge: null, push: false },
        { key: 'ASSIGNED_INPUT', badge: 'GRAY', push: null },
      ],
    };

    expect(preferences).toEqual(expectedPreferences);
    expect(await readPreferences()).toEqual(expectedPreferences);
    expect((await findStoredUserWorkspace()).inboxAttentionPreferences).toEqual(
      {
        member: {
          MENTION: { push: false },
          ASSIGNED_INPUT: { badge: 'GRAY' },
        },
      },
    );
  });

  it('should replace the member preferences instead of merging into them', async () => {
    await setPreferencesOrThrow([{ key: 'MENTION', push: false }]);

    expect(
      await setPreferencesOrThrow([{ key: 'FOLLOWED', badge: 'NONE' }]),
    ).toEqual({ member: [{ key: 'FOLLOWED', badge: 'NONE', push: null }] });
  });

  it('should reset to the defaults with an empty list', async () => {
    await setPreferencesOrThrow([{ key: 'MENTION', push: false }]);

    expect(await setPreferencesOrThrow([])).toEqual({ member: [] });
    expect((await findStoredUserWorkspace()).inboxAttentionPreferences).toEqual(
      { member: {} },
    );
  });

  it.each<[string, PreferenceInput[]]>([
    [
      'a key listed twice',
      [
        { key: 'MENTION', push: false },
        { key: 'MENTION', badge: 'GRAY' },
      ],
    ],
    ['an unknown key', [{ key: 'QUESTION', push: false }]],
    ['an unknown badge', [{ key: 'MENTION', badge: 'BLUE' }]],
  ])('should refuse %s', async (_label, preferences) => {
    const response = await setPreferences(preferences);

    expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    expect((await findStoredUserWorkspace()).inboxAttentionPreferences).toEqual(
      {},
    );
  });

  it('should ignore the old notification level when reading and writing', async () => {
    await storeUserWorkspaceSettings({
      inboxNotificationLevel: AGENT_CHAT_INBOX_NOTIFICATION_LEVEL.NONE,
    });

    expect(await readPreferences()).toEqual({ member: [] });

    await setPreferencesOrThrow([{ key: 'FOLLOWED', badge: 'GRAY' }]);

    const storedUserWorkspace = await findStoredUserWorkspace();

    expect(storedUserWorkspace.inboxAttentionPreferences).toEqual({
      member: { FOLLOWED: { badge: 'GRAY' } },
    });
    expect(storedUserWorkspace.inboxNotificationLevel).toBe(
      AGENT_CHAT_INBOX_NOTIFICATION_LEVEL.NONE,
    );
  });

  it('should read a corrupt stored value as no preference', async () => {
    await storeUserWorkspaceSettings({
      inboxAttentionPreferences: JSON.parse(
        '["member"]',
      ) as InboxAttentionPreferences,
    });

    expect(await readPreferences()).toEqual({ member: [] });
  });
});
