import { type InboxAttentionPreferences } from 'twenty-shared/ai';

import { BackfillInboxPushPreferencesFromNotificationLevelSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796820217945-backfill-inbox-push-preferences-from-notification-level';

jest.useRealTimers();

type InboxSettingsRow = {
  id: string;
  inboxNotificationLevel: string;
  inboxAttentionPreferences: InboxAttentionPreferences;
};

describe('2-72 slow instance command 1796820217945 - backfill inbox push preferences from the notification level (integration)', () => {
  const command =
    new BackfillInboxPushPreferencesFromNotificationLevelSlowInstanceCommand();
  let originalRows: InboxSettingsRow[] = [];

  const findUserWorkspaces = async (
    count: number,
  ): Promise<InboxSettingsRow[]> => {
    originalRows = await globalThis.testDataSource.query(
      `SELECT "id", "inboxNotificationLevel", "inboxAttentionPreferences"
       FROM "core"."userWorkspace"
       ORDER BY "id"
       LIMIT $1`,
      [count],
    );

    return originalRows;
  };

  const setInboxSettings = async ({
    id,
    inboxNotificationLevel,
    inboxAttentionPreferences,
  }: InboxSettingsRow) => {
    await globalThis.testDataSource.query(
      `UPDATE "core"."userWorkspace"
       SET "inboxNotificationLevel" = $2, "inboxAttentionPreferences" = $3
       WHERE "id" = $1`,
      [id, inboxNotificationLevel, inboxAttentionPreferences],
    );
  };

  const findInboxAttentionPreferences = async (
    userWorkspaceId: string,
  ): Promise<InboxAttentionPreferences> => {
    const [{ inboxAttentionPreferences }] =
      await globalThis.testDataSource.query(
        `SELECT "inboxAttentionPreferences" FROM "core"."userWorkspace" WHERE "id" = $1`,
        [userWorkspaceId],
      );

    return inboxAttentionPreferences;
  };

  afterEach(async () => {
    for (const originalRow of originalRows) {
      await setInboxSettings(originalRow);
    }
    originalRows = [];
  });

  it('turns push off for the choices of the notification level and keeps existing member preferences', async () => {
    const [
      withoutPush,
      withoutFollowedPush,
      withEveryPush,
      withMemberPreferences,
    ] = await findUserWorkspaces(4);

    await setInboxSettings({
      id: withoutPush.id,
      inboxNotificationLevel: 'NONE',
      inboxAttentionPreferences: {},
    });
    await setInboxSettings({
      id: withoutFollowedPush.id,
      inboxNotificationLevel: 'DIRECT_MENTIONS_AND_ASSIGNED',
      inboxAttentionPreferences: {},
    });
    await setInboxSettings({
      id: withEveryPush.id,
      inboxNotificationLevel: 'ALL_FOLLOWED',
      inboxAttentionPreferences: {},
    });
    await setInboxSettings({
      id: withMemberPreferences.id,
      inboxNotificationLevel: 'NONE',
      inboxAttentionPreferences: { member: { MENTION: { badge: 'GRAY' } } },
    });

    await command.runDataMigration(globalThis.testDataSource);

    expect(await findInboxAttentionPreferences(withoutPush.id)).toEqual({
      member: {
        DIRECT_MESSAGE: { push: false },
        MENTION: { push: false },
        ASSIGNED_INPUT: { push: false },
        ASSIGNED: { push: false },
        FOLLOWED: { push: false },
      },
    });
    expect(await findInboxAttentionPreferences(withoutFollowedPush.id)).toEqual(
      { member: { FOLLOWED: { push: false } } },
    );
    expect(await findInboxAttentionPreferences(withEveryPush.id)).toEqual({});
    expect(
      await findInboxAttentionPreferences(withMemberPreferences.id),
    ).toEqual({ member: { MENTION: { badge: 'GRAY' } } });
  });
});
