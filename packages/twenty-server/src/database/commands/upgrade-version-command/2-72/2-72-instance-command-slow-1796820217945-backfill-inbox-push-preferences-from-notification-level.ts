import { type DataSource, type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

const MEMBER_PREFERENCES_WITHOUT_PUSH =
  '{"DIRECT_MESSAGE":{"push":false},"MENTION":{"push":false},"ASSIGNED_INPUT":{"push":false},"ASSIGNED":{"push":false},"FOLLOWED":{"push":false}}';

const MEMBER_PREFERENCES_WITHOUT_FOLLOWED_PUSH = '{"FOLLOWED":{"push":false}}';

@RegisteredInstanceCommand('2.72.0', 1796820217945, { type: 'slow' })
export class BackfillInboxPushPreferencesFromNotificationLevelSlowInstanceCommand
  implements SlowInstanceCommand
{
  async runDataMigration(dataSource: DataSource): Promise<void> {
    await dataSource.query(
      `UPDATE "core"."userWorkspace"
       SET "inboxAttentionPreferences" = "inboxAttentionPreferences" || jsonb_build_object(
         'member',
         CASE "inboxNotificationLevel"
           WHEN 'NONE' THEN $1::jsonb
           ELSE $2::jsonb
         END
       )
       WHERE "inboxNotificationLevel" IN ('NONE', 'DIRECT_MENTIONS_AND_ASSIGNED')
         AND NOT ("inboxAttentionPreferences" ? 'member')`,
      [
        MEMBER_PREFERENCES_WITHOUT_PUSH,
        MEMBER_PREFERENCES_WITHOUT_FOLLOWED_PUSH,
      ],
    );
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
