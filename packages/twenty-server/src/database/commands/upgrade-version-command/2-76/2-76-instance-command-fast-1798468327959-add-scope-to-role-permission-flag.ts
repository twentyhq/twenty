import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798468327959)
export class AddScopeToRolePermissionFlagFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE TYPE "core"."rolePermissionFlag_scope_enum" AS ENUM(\'ALL_ITEMS\', \'ONE_ITEM\')');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD "scope" "core"."rolePermissionFlag_scope_enum" NOT NULL DEFAULT \'ALL_ITEMS\'');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD "workflowId" uuid');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD "agentChatChannelId" uuid');
    await queryRunner.query('CREATE UNIQUE INDEX "IDX_ROLE_PERMISSION_FLAG_ALL_ITEMS_UNIQUE" ON "core"."rolePermissionFlag" ("permissionFlagId", "roleId") WHERE "scope" = \'ALL_ITEMS\'');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP CONSTRAINT "IDX_ROLE_PERMISSION_FLAG_PERMISSION_FLAG_ID_ROLE_ID_UNIQUE"');
    await queryRunner.query('CREATE INDEX "IDX_ROLE_PERMISSION_FLAG_WORKFLOW_ID" ON "core"."rolePermissionFlag" ("workflowId") ');
    await queryRunner.query('CREATE INDEX "IDX_ROLE_PERMISSION_FLAG_AGENT_CHAT_CHANNEL_ID" ON "core"."rolePermissionFlag" ("agentChatChannelId") ');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "IDX_ROLE_PERMISSION_FLAG_WORKFLOW_UNIQUE" UNIQUE ("permissionFlagId", "roleId", "workflowId")');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "IDX_ROLE_PERMISSION_FLAG_AGENT_CHAT_CHANNEL_UNIQUE" UNIQUE ("permissionFlagId", "roleId", "agentChatChannelId")');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "CHK_role_permission_flag_scope_item" CHECK ((("workflowId" IS NOT NULL)::int + ("agentChatChannelId" IS NOT NULL)::int) = (CASE WHEN "scope" = \'ALL_ITEMS\' THEN 0 ELSE 1 END))');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "FK_ROLE_PERMISSION_FLAG_WORKFLOW_ID" FOREIGN KEY ("workflowId") REFERENCES "core"."workflow"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "FK_ROLE_PERMISSION_FLAG_AGENT_CHAT_CHANNEL_ID" FOREIGN KEY ("agentChatChannelId") REFERENCES "core"."inboxChannel"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DELETE FROM "core"."rolePermissionFlag" WHERE "scope" = \'ONE_ITEM\'');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" ADD CONSTRAINT "IDX_ROLE_PERMISSION_FLAG_PERMISSION_FLAG_ID_ROLE_ID_UNIQUE" UNIQUE ("permissionFlagId", "roleId")');
    await queryRunner.query('DROP INDEX "core"."IDX_ROLE_PERMISSION_FLAG_ALL_ITEMS_UNIQUE"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP CONSTRAINT "CHK_role_permission_flag_scope_item"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP COLUMN "agentChatChannelId"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP COLUMN "workflowId"');
    await queryRunner.query('ALTER TABLE "core"."rolePermissionFlag" DROP COLUMN "scope"');
    await queryRunner.query('DROP TYPE "core"."rolePermissionFlag_scope_enum"');
  }
}
