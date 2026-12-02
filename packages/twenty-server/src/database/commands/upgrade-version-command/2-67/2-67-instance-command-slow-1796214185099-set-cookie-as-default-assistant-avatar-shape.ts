import { type DataSource, type QueryRunner } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

const PREVIOUS_DEFAULT_ASSISTANT_PROFILE =
  '{"displayName":"Ada","avatarShape":"circle","avatarColor":"blue","avatarFace":"default","isAvatarAnimated":true}';

const DEFAULT_ASSISTANT_PROFILE =
  '{"displayName":"Ada","avatarShape":"cookie","avatarColor":"blue","avatarFace":"default","isAvatarAnimated":true}';

@RegisteredInstanceCommand('2.67.0', 1796214185099, { type: 'slow' })
export class SetCookieAsDefaultAssistantAvatarShapeSlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const workspaces: { id: string }[] = await dataSource.query(
      `SELECT "id" FROM "core"."workspace"
       WHERE "aiChatAssistantProfile" = $1::jsonb`,
      [PREVIOUS_DEFAULT_ASSISTANT_PROFILE],
    );

    await dataSource.query(
      `UPDATE "core"."workspace"
       SET "aiChatAssistantProfile" = $1::jsonb
       WHERE "aiChatAssistantProfile" = $2::jsonb`,
      [DEFAULT_ASSISTANT_PROFILE, PREVIOUS_DEFAULT_ASSISTANT_PROFILE],
    );

    for (const workspace of workspaces) {
      await this.coreEntityCacheService.invalidate(
        'workspaceEntity',
        workspace.id,
      );
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."workspace" ALTER COLUMN "aiChatAssistantProfile" SET DEFAULT '${DEFAULT_ASSISTANT_PROFILE}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "core"."workspace" ALTER COLUMN "aiChatAssistantProfile" SET DEFAULT '${PREVIOUS_DEFAULT_ASSISTANT_PROFILE}'`,
    );
  }
}
