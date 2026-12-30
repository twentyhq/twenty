import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.79.0', 1798649425805)
export class DropLegacyTriggerColumnsFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."logicFunction" DROP COLUMN "cronTriggerSettings", DROP COLUMN "databaseEventTriggerSettings", DROP COLUMN "httpRouteTriggerSettings", DROP COLUMN "appEventTriggerSettings"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."agent" DROP COLUMN "triggers"',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."agent" ADD "triggers" jsonb NOT NULL DEFAULT \'[]\'',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."logicFunction" ADD "cronTriggerSettings" jsonb, ADD "databaseEventTriggerSettings" jsonb, ADD "httpRouteTriggerSettings" jsonb, ADD "appEventTriggerSettings" jsonb',
    );
  }
}
