import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

const VIEW_CHILDREN_TABLES = [
  'viewGroup',
  'viewFilter',
  'viewFilterGroup',
  'viewSort',
] as const;

@RegisteredInstanceCommand('2.75.0', 1798013416335)
export class AddOverridesToViewChildrenFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of VIEW_CHILDREN_TABLES) {
      await queryRunner.query(
        `ALTER TABLE "core"."${table}" ADD COLUMN IF NOT EXISTS "overrides" jsonb, ADD COLUMN IF NOT EXISTS "isActive" boolean NOT NULL DEFAULT true`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of VIEW_CHILDREN_TABLES) {
      await queryRunner.query(
        `ALTER TABLE "core"."${table}" DROP COLUMN IF EXISTS "isActive", DROP COLUMN IF EXISTS "overrides"`,
      );
    }
  }
}
