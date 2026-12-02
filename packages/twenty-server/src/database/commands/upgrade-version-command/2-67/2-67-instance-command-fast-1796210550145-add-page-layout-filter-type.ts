import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.67.0', 1796210550145)
export class AddPageLayoutFilterTypeFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE TYPE "core"."pageLayoutFilterType" AS ENUM(\'DATE\')');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" ADD "type" "core"."pageLayoutFilterType" NOT NULL');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" ALTER COLUMN "fieldMetadataId" DROP NOT NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" ALTER COLUMN "fieldMetadataId" SET NOT NULL');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" DROP COLUMN "type"');
    await queryRunner.query('DROP TYPE "core"."pageLayoutFilterType"');
  }
}
