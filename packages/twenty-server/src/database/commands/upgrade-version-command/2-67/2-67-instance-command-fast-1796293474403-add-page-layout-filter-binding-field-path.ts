import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.67.0', 1796293474403)
export class AddPageLayoutFilterBindingFieldPathFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD "relationTargetFieldMetadataId" uuid');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD "subFieldName" text');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_BINDING_RELATION_TARGET_FIELD_ID" ON "core"."pageLayoutFilterBinding" ("relationTargetFieldMetadataId") WHERE "relationTargetFieldMetadataId" IS NOT NULL');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD CONSTRAINT "FK_92aaa2b61440e1872ea8b73fa01" FOREIGN KEY ("relationTargetFieldMetadataId") REFERENCES "core"."fieldMetadata"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP CONSTRAINT "FK_92aaa2b61440e1872ea8b73fa01"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_BINDING_RELATION_TARGET_FIELD_ID"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP COLUMN "subFieldName"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP COLUMN "relationTargetFieldMetadataId"');
  }
}
