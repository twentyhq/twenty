import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.78.0', 1798726500000)
export class AddPageLayoutIdToRolePermissionFlagFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP CONSTRAINT "CHK_role_permission_flag_scope_item"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD "pageLayoutId" uuid');
    await queryRunner.query('CREATE INDEX "IDX_ROLE_PERMISSION_FLAG_PAGE_LAYOUT_ID" ON "core"."rolePermissionFlag" ("pageLayoutId") ');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "IDX_ROLE_PERMISSION_FLAG_PAGE_LAYOUT_UNIQUE" UNIQUE ("permissionFlagId", "roleId", "pageLayoutId")');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "CHK_role_permission_flag_scope_item" CHECK ((("workflowId" IS NOT NULL)::int + ("inboxChannelId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("viewId" IS NOT NULL)::int + ("pageLayoutId" IS NOT NULL)::int) = (CASE WHEN "scope" = \'ALL_ITEMS\' THEN 0 ELSE 1 END))');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "FK_ROLE_PERMISSION_FLAG_PAGE_LAYOUT_ID" FOREIGN KEY ("pageLayoutId") REFERENCES "core"."pageLayout"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DELETE FROM "core"."rolePermissionFlag" WHERE "pageLayoutId" IS NOT NULL');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP CONSTRAINT "CHK_role_permission_flag_scope_item"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP COLUMN "pageLayoutId"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "CHK_role_permission_flag_scope_item" CHECK ((("workflowId" IS NOT NULL)::int + ("inboxChannelId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("viewId" IS NOT NULL)::int) = (CASE WHEN "scope" = \'ALL_ITEMS\' THEN 0 ELSE 1 END))');
  }
}
