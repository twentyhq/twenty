import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.72.0', 1796742656464)
export class AddRoleToMetadataShareFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD "sharedWithRoleId" uuid',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ALTER COLUMN "sharedWithUserWorkspaceId" DROP NOT NULL',
    );
    await queryRunner.query(
      'ALTER INDEX "core"."IDX_METADATA_SHARE_UNIQUE" RENAME TO "IDX_METADATA_SHARE_USER_WORKSPACE_UNIQUE"',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_METADATA_SHARE_SHARED_WITH_ROLE_ID" ON "core"."metadataShare" ("sharedWithRoleId") ',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "IDX_METADATA_SHARE_ROLE_UNIQUE" ON "core"."metadataShare" ("workspaceId", "metadataName", "metadataId", "sharedWithRoleId") ',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "CHK_metadata_share_single_shared_with_principal" CHECK ((("sharedWithUserWorkspaceId" IS NOT NULL)::int + ("sharedWithRoleId" IS NOT NULL)::int) = 1)',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ADD CONSTRAINT "FK_METADATA_SHARE_SHARED_WITH_ROLE_ID" FOREIGN KEY ("sharedWithRoleId") REFERENCES "core"."role"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DELETE FROM "core"."metadataShare" WHERE "sharedWithRoleId" IS NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP CONSTRAINT "FK_METADATA_SHARE_SHARED_WITH_ROLE_ID"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP CONSTRAINT "CHK_metadata_share_single_shared_with_principal"',
    );
    await queryRunner.query('DROP INDEX "core"."IDX_METADATA_SHARE_ROLE_UNIQUE"');
    await queryRunner.query(
      'DROP INDEX "core"."IDX_METADATA_SHARE_SHARED_WITH_ROLE_ID"',
    );
    await queryRunner.query(
      'ALTER INDEX "core"."IDX_METADATA_SHARE_USER_WORKSPACE_UNIQUE" RENAME TO "IDX_METADATA_SHARE_UNIQUE"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" ALTER COLUMN "sharedWithUserWorkspaceId" SET NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."metadataShare" DROP COLUMN "sharedWithRoleId"',
    );
  }
}
