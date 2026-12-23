import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.75.0', 1798025423865)
export class AddPermissionFlagPresentationFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."permissionFlag" ADD "isRelevantForUsers" boolean NOT NULL DEFAULT true, ADD "isRelevantForAgents" boolean NOT NULL DEFAULT true, ADD "isRelevantForApiKeys" boolean NOT NULL DEFAULT true, ADD "position" integer NOT NULL DEFAULT 0',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."permissionFlag" DROP COLUMN "position", DROP COLUMN "isRelevantForApiKeys", DROP COLUMN "isRelevantForAgents", DROP COLUMN "isRelevantForUsers"',
    );
  }
}
