import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.73.0', 1797249570499)
export class AddPageLayoutFilterTargetObjectConstraintsFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_TARGET_OBJECT_METADATA_ID" ON "core"."pageLayoutFilter" ("targetObjectMetadataId") ',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" ADD CONSTRAINT "FK_1bb768c5a68e624ccb006daf031" FOREIGN KEY ("targetObjectMetadataId") REFERENCES "core"."objectMetadata"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."pageLayoutFilter" DROP CONSTRAINT "FK_1bb768c5a68e624ccb006daf031"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_TARGET_OBJECT_METADATA_ID"',
    );
  }
}
