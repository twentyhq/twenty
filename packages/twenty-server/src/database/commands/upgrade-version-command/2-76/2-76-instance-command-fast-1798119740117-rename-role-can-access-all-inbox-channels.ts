import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798119740117)
export class RenameRoleCanAccessAllInboxChannelsFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 2.75 pods read the old column during the rollout, so copy it instead of
    // renaming it. A slow backfill would run once 2.76 serves, and hide channels
    // until then. Only full-access roles are written, to keep the lock short.
    await queryRunner.query('ALTER TABLE "core"."role" ADD "canAccessAllInboxChannels" boolean NOT NULL DEFAULT false');
    // oxlint-disable-next-line twenty/no-data-mutation-in-fast-instance-command
    await queryRunner.query('UPDATE "core"."role" SET "canAccessAllInboxChannels" = true WHERE "canAccessAllAgentChatChannels" = true');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."role" DROP COLUMN "canAccessAllInboxChannels"');
  }
}
