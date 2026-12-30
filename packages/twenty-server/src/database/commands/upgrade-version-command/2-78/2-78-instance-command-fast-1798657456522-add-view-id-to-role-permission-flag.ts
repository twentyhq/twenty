import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.78.0', 1798657456522)
export class AddViewIdToRolePermissionFlagFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP CONSTRAINT "CHK_role_permission_flag_scope_item"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD "viewId" uuid');
    await queryRunner.query('CREATE INDEX "IDX_ROLE_PERMISSION_FLAG_VIEW_ID" ON "core"."rolePermissionFlag" ("viewId") ');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "IDX_ROLE_PERMISSION_FLAG_VIEW_UNIQUE" UNIQUE ("permissionFlagId", "roleId", "viewId")');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "CHK_role_permission_flag_scope_item" CHECK ((("workflowId" IS NOT NULL)::int + ("inboxChannelId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("viewId" IS NOT NULL)::int) = (CASE WHEN "scope" = \'ALL_ITEMS\' THEN 0 ELSE 1 END))');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "FK_ROLE_PERMISSION_FLAG_VIEW_ID" FOREIGN KEY ("viewId") REFERENCES "core"."view"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DELETE FROM "core"."rolePermissionFlag" WHERE "viewId" IS NOT NULL');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP CONSTRAINT "CHK_role_permission_flag_scope_item"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP COLUMN "viewId"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "CHK_role_permission_flag_scope_item" CHECK ((("workflowId" IS NOT NULL)::int + ("inboxChannelId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int) = (CASE WHEN "scope" = \'ALL_ITEMS\' THEN 0 ELSE 1 END))');
  }
}
