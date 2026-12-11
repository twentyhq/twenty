import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.72.0', 1796984404958)
export class AddPageLayoutWidthFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "core"."pageLayout_width_enum" AS ENUM('NARROW', 'WIDE', 'FULL')`,
    );
    await queryRunner.query(
      `ALTER TABLE "core"."pageLayout" ADD "width" "core"."pageLayout_width_enum" NOT NULL DEFAULT 'WIDE'`,
    );
    await queryRunner.query(
      `UPDATE "core"."pageLayout" SET "width" = 'NARROW' WHERE "isFullWidth" = false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "core"."pageLayout" SET "isFullWidth" = ("width" <> 'NARROW')`,
    );
    await queryRunner.query(
      `ALTER TABLE "core"."pageLayout" DROP COLUMN "width"`,
    );
    await queryRunner.query(`DROP TYPE "core"."pageLayout_width_enum"`);
  }
}
