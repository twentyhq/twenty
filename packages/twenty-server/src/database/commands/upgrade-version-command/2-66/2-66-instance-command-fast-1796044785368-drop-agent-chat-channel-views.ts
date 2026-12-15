import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.66.0', 1796044785368)
export class DropAgentChatChannelViewsFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP VIEW "core"."agentChatChannelRole"');
    await queryRunner.query('DROP VIEW "core"."agentChatChannel"');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE VIEW "core"."agentChatChannel" AS SELECT * FROM "core"."inboxChannel"',
    );
    await queryRunner.query(
      'CREATE VIEW "core"."agentChatChannelRole" AS SELECT * FROM "core"."inboxChannelRole"',
    );
  }
}
