import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.78.0', 1798723800000)
export class AddPrivacyToPageLayoutFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."pageLayout" ADD "isPrivate" boolean NOT NULL DEFAULT false');
    await queryRunner.query('ALTER TABLE "core"."pageLayout" ADD "createdByUserWorkspaceId" uuid');
    await queryRunner.query('CREATE INDEX "IDX_PAGE_LAYOUT_CREATED_BY_USER_WORKSPACE" ON "core"."pageLayout" ("createdByUserWorkspaceId") ');
    await queryRunner.query('ALTER TABLE "core"."pageLayout" ADD CONSTRAINT "FK_PAGE_LAYOUT_CREATED_BY_USER_WORKSPACE_ID" FOREIGN KEY ("createdByUserWorkspaceId") REFERENCES "core"."userWorkspace"("id") ON DELETE SET NULL ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."pageLayout" DROP COLUMN "createdByUserWorkspaceId"');
    await queryRunner.query('ALTER TABLE "core"."pageLayout" DROP COLUMN "isPrivate"');
  }
}
