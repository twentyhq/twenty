import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.67.0', 1796296689874)
export class AddPageLayoutFilterBindingFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE TABLE "core"."pageLayoutFilterBinding" ("workspaceId" uuid NOT NULL, "universalIdentifier" uuid NOT NULL, "applicationId" uuid NOT NULL, "overrides" jsonb, "isActive" boolean NOT NULL DEFAULT true, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pageLayoutFilterId" uuid NOT NULL, "pageLayoutWidgetId" uuid NOT NULL, "fieldMetadataId" uuid NOT NULL, "relationTargetFieldMetadataId" uuid, "subFieldName" character varying, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_0621d388c6bb6fb776354e4ada2" PRIMARY KEY ("id"))');
    await queryRunner.query('CREATE UNIQUE INDEX "IDX_5a69242d38fd16ba661cd423e1" ON "core"."pageLayoutFilterBinding" ("workspaceId", "universalIdentifier") ');
    await queryRunner.query('CREATE UNIQUE INDEX "IDX_PAGE_LAYOUT_FILTER_BINDING_FILTER_ID_WIDGET_ID" ON "core"."pageLayoutFilterBinding" ("pageLayoutFilterId", "pageLayoutWidgetId") ');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_BINDING_RELATION_TARGET_FIELD_ID" ON "core"."pageLayoutFilterBinding" ("relationTargetFieldMetadataId") WHERE "relationTargetFieldMetadataId" IS NOT NULL');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_BINDING_FIELD_METADATA_ID" ON "core"."pageLayoutFilterBinding" ("fieldMetadataId") ');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_BINDING_WIDGET_ID" ON "core"."pageLayoutFilterBinding" ("pageLayoutWidgetId") ');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_FILTER_BINDING_APPLICATION_ID" ON "core"."pageLayoutFilterBinding" ("applicationId") ');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD CONSTRAINT "FK_19402faa1eb35ecbc62058df99c" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD CONSTRAINT "FK_1e38e1e50bc81f9065d901f431f" FOREIGN KEY ("applicationId") REFERENCES "core"."application"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD CONSTRAINT "FK_f2efbef8de982d1fd8d0ab5dd71" FOREIGN KEY ("pageLayoutFilterId") REFERENCES "core"."pageLayoutFilter"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD CONSTRAINT "FK_19e09cdfa93c042977e9454aae2" FOREIGN KEY ("pageLayoutWidgetId") REFERENCES "core"."pageLayoutWidget"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD CONSTRAINT "FK_2257fde933b607805c5caf76138" FOREIGN KEY ("fieldMetadataId") REFERENCES "core"."fieldMetadata"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" ADD CONSTRAINT "FK_92aaa2b61440e1872ea8b73fa01" FOREIGN KEY ("relationTargetFieldMetadataId") REFERENCES "core"."fieldMetadata"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP CONSTRAINT "FK_92aaa2b61440e1872ea8b73fa01"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP CONSTRAINT "FK_2257fde933b607805c5caf76138"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP CONSTRAINT "FK_19e09cdfa93c042977e9454aae2"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP CONSTRAINT "FK_f2efbef8de982d1fd8d0ab5dd71"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP CONSTRAINT "FK_1e38e1e50bc81f9065d901f431f"');
    await queryRunner.query('ALTER TABLE "core"."pageLayoutFilterBinding" DROP CONSTRAINT "FK_19402faa1eb35ecbc62058df99c"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_BINDING_APPLICATION_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_BINDING_WIDGET_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_BINDING_FIELD_METADATA_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_BINDING_RELATION_TARGET_FIELD_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_PAGE_LAYOUT_FILTER_BINDING_FILTER_ID_WIDGET_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_5a69242d38fd16ba661cd423e1"');
    await queryRunner.query('DROP TABLE "core"."pageLayoutFilterBinding"');
  }
}
