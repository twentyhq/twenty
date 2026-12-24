import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798119740117)
export class RenameRoleCanAccessAllInboxChannelsFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."role" RENAME COLUMN "canAccessAllAgentChatChannels" TO "canAccessAllInboxChannels"');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."role" RENAME COLUMN "canAccessAllInboxChannels" TO "canAccessAllAgentChatChannels"');
  }
}
