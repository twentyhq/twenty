import { type DataSource, type QueryRunner } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type SlowInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/slow-instance-command.interface';

@RegisteredInstanceCommand('2.72.0', 1796758830053, { type: 'slow' })
export class ReplaceSleepyAssistantAvatarFaceSlowInstanceCommand
  implements SlowInstanceCommand
{
  constructor(
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  async runDataMigration(dataSource: DataSource): Promise<void> {
    const [updatedWorkspaces] = await dataSource.query<
      [{ id: string }[], number]
    >(
      `UPDATE "core"."workspace"
       SET "aiChatAssistantProfile" = jsonb_set("aiChatAssistantProfile", '{avatarFace}', '"curious"')
       WHERE "aiChatAssistantProfile"->>'avatarFace' = 'sleepy'
       RETURNING "id"`,
    );

    for (const workspace of updatedWorkspaces) {
      await this.coreEntityCacheService.invalidate(
        'workspaceEntity',
        workspace.id,
      );
    }
  }

  public async up(_queryRunner: QueryRunner): Promise<void> {
    return;
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    return;
  }
}
