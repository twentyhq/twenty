import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.66.0', 1796127563937)
export class AddPageLayoutFilterFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE TABLE "core"."pageLayoutFilter" ("workspaceId" uuid NOT NULL, "universalIdentifier" uuid NOT NULL, "applicationId" uuid NOT NULL, "overrides" jsonb, "isActive" boolean NOT NULL DEFAULT true, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pageLayoutId" uuid NOT NULL, "label" text NOT NULL, "icon" character varying, "position" double precision NOT NULL DEFAULT \'0\', "fieldMetadataId" uuid NOT NULL, "defaultValue" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_5d38be6b5cc94a51263cd04712f" PRIMARY KEY ("id"))');
    await queryRunner.query('CREATE UNIQUE INDEX "IDX_1dd0ec139674dd86e19fea6336" ON "core"."pageLayoutFilter" ("workspaceId", "universalIdentifier") ');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_FIELD_METADATA_ID" ON "core"."pageLayoutFilter" ("fieldMetadataId") ');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_PAGE_LAYOUT_ID" ON "core"."pageLayoutFilter" ("pageLayoutId") ');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_WORKSPACE_ID_PAGE_LAYOUT_ID" ON "core"."pageLayoutFilter" ("workspaceId", "pageLayoutId") WHERE "deletedAt" IS NULL');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_APPLICATION_ID" ON "core"."pageLayoutFilter" ("applicationId") ');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" ADD CONSTRAINT "FK_b5cad9c486aa26ce7a79f1b404d" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" ADD CONSTRAINT "FK_bcdaf2cb51a6574477a3b5e8336" FOREIGN KEY ("applicationId") REFERENCES "core"."application"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" ADD CONSTRAINT "FK_32311d1490e4b87a78e48074d81" FOREIGN KEY ("pageLayoutId") REFERENCES "core"."pageLayout"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" ADD CONSTRAINT "FK_6b65bf491a7212fdb73860918c0" FOREIGN KEY ("fieldMetadataId") REFERENCES "core"."fieldMetadata"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" DROP CONSTRAINT "FK_6b65bf491a7212fdb73860918c0"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" DROP CONSTRAINT "FK_32311d1490e4b87a78e48074d81"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" DROP CONSTRAINT "FK_bcdaf2cb51a6574477a3b5e8336"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilter" DROP CONSTRAINT "FK_b5cad9c486aa26ce7a79f1b404d"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_APPLICATION_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_WORKSPACE_ID_PAGE_LAYOUT_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_PAGE_LAYOUT_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_FIELD_METADATA_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_1dd0ec139674dd86e19fea6336"');
    await queryRunner.query('DROP TABLE "core"."pageLayoutFilter"');
  }
}
