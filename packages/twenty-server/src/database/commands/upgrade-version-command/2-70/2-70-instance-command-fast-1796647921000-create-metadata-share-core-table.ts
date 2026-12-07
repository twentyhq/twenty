import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.70.0', 1796647921000)
export class CreateMetadataShareCoreTableFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE "core"."metadataShare" ("workspaceId" uuid NOT NULL, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "metadataName" character varying NOT NULL, "metadataId" uuid NOT NULL, "sharedWithUserWorkspaceId" uuid NOT NULL, "applicationId" uuid NOT NULL, "createdByUserWorkspaceId" uuid, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ec1c57b7c8f975ea2c60b76879e" PRIMARY KEY ("id"))',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID" ON "core"."metadataShare" ("sharedWithUserWorkspaceId") ',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_METADATA_SHARE_APPLICATION_ID" ON "core"."metadataShare" ("applicationId") ',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "IDX_METADATA_SHARE_UNIQUE" ON "core"."metadataShare" ("workspaceId", "metadataName", "metadataId", "sharedWithUserWorkspaceId") ',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_0673c753028c2a5b34fededd5aa" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID" FOREIGN KEY ("sharedWithUserWorkspaceId") REFERENCES "core"."userWorkspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_APPLICATION_ID" FOREIGN KEY ("applicationId") REFERENCES "core"."application"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_CREATED_BY_USER_WORKSPACE" FOREIGN KEY ("createdByUserWorkspaceId") REFERENCES "core"."userWorkspace"("id") ON DELETE SET NULL ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP CONSTRAINT "FK_METADATA_SHARE_CREATED_BY_USER_WORKSPACE"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP CONSTRAINT "FK_METADATA_SHARE_APPLICATION_ID"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP CONSTRAINT "FK_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP CONSTRAINT "FK_0673c753028c2a5b34fededd5aa"',
    );
    await queryRunner.query('DROP INDEX "core"."IDX_METADATA_SHARE_UNIQUE"');
    await queryRunner.query(
      'DROP INDEX "core"."IDX_METADATA_SHARE_APPLICATION_ID"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID"',
    );
    await queryRunner.query('DROP TABLE "core"."metadataShare"');
  }
}
