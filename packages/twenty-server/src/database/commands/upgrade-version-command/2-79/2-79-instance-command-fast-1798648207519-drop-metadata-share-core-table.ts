import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.79.0', 1798648207519)
export class DropMetadataShareCoreTableFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "core"."metadataShare"');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE "core"."metadataShare" ("workspaceId" uuid NOT NULL, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "metadataName" character varying NOT NULL, "metadataId" uuid NOT NULL, "sharedWithUserWorkspaceId" uuid, "sharedWithRoleId" uuid, "applicationId" uuid NOT NULL, "createdByUserWorkspaceId" uuid, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_metadata_share_single_shared_with_principal" CHECK ((("sharedWithUserWorkspaceId" IS NOT NULL)::int + ("sharedWithRoleId" IS NOT NULL)::int) = 1), CONSTRAINT "PK_ec1c57b7c8f975ea2c60b76879e" PRIMARY KEY ("id"))',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID" ON "core"."metadataShare" ("sharedWithUserWorkspaceId") ',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_METADATA_SHARE_SHARED_WITH_ROLE_ID" ON "core"."metadataShare" ("sharedWithRoleId") ',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_METADATA_SHARE_APPLICATION_ID" ON "core"."metadataShare" ("applicationId") ',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "IDX_METADATA_SHARE_USER_WORKSPACE_UNIQUE" ON "core"."metadataShare" ("workspaceId", "metadataName", "metadataId", "sharedWithUserWorkspaceId") ',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "IDX_METADATA_SHARE_ROLE_UNIQUE" ON "core"."metadataShare" ("workspaceId", "metadataName", "metadataId", "sharedWithRoleId") ',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_0673c753028c2a5b34fededd5aa" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID" FOREIGN KEY ("sharedWithUserWorkspaceId") REFERENCES "core"."userWorkspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_SHARED_WITH_ROLE_ID" FOREIGN KEY ("sharedWithRoleId") REFERENCES "core"."role"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_APPLICATION_ID" FOREIGN KEY ("applicationId") REFERENCES "core"."application"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_CREATED_BY_USER_WORKSPACE" FOREIGN KEY ("createdByUserWorkspaceId") REFERENCES "core"."userWorkspace"("id") ON DELETE SET NULL ON UPDATE NO ACTION',
    );
  }
}
