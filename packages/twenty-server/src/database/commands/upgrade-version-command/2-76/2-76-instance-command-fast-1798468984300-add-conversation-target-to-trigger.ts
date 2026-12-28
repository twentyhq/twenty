import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798468984300)
export class AddConversationTargetToTriggerFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "core"."trigger_type_enum" ADD VALUE IF NOT EXISTS 'ONCE'`,
    );
    await queryRunner.query(
      `ALTER TABLE "core"."trigger"
        ADD "inboxThreadId" uuid,
        ADD "expiresAt" TIMESTAMP WITH TIME ZONE,
        ADD "isPrivate" boolean NOT NULL DEFAULT false,
        ADD "createdByUserWorkspaceId" uuid`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" DROP CONSTRAINT "CHK_trigger_single_target"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" ADD CONSTRAINT "CHK_trigger_single_target" CHECK ((("logicFunctionId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("workflowId" IS NOT NULL)::int + ("inboxThreadId" IS NOT NULL)::int) = 1)',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" ADD CONSTRAINT "FK_TRIGGER_CREATED_BY_USER_WORKSPACE" FOREIGN KEY ("createdByUserWorkspaceId") REFERENCES "core"."userWorkspace"("id") ON DELETE SET NULL ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_TRIGGER_INBOX_THREAD_ID" ON "core"."trigger" ("inboxThreadId") ',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_TRIGGER_CREATED_BY_USER_WORKSPACE" ON "core"."trigger" ("createdByUserWorkspaceId") ',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "core"."trigger" WHERE "inboxThreadId" IS NOT NULL OR "type" = 'ONCE'`,
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_TRIGGER_CREATED_BY_USER_WORKSPACE"',
    );
    await queryRunner.query('DROP INDEX "core"."IDX_TRIGGER_INBOX_THREAD_ID"');
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" DROP CONSTRAINT "FK_TRIGGER_CREATED_BY_USER_WORKSPACE"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" DROP CONSTRAINT "CHK_trigger_single_target"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" ADD CONSTRAINT "CHK_trigger_single_target" CHECK ((("logicFunctionId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("workflowId" IS NOT NULL)::int) = 1)',
    );
    await queryRunner.query(
      `ALTER TABLE "core"."trigger"
        DROP COLUMN "createdByUserWorkspaceId",
        DROP COLUMN "isPrivate",
        DROP COLUMN "expiresAt",
        DROP COLUMN "inboxThreadId"`,
    );
    await queryRunner.query(
      `CREATE TYPE "core"."trigger_type_enum_old" AS ENUM('CRON', 'DATABASE_EVENT', 'APP_EVENT', 'ROUTE')`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."trigger" ALTER COLUMN "type" TYPE "core"."trigger_type_enum_old" USING "type"::"text"::"core"."trigger_type_enum_old"',
    );
    await queryRunner.query('DROP TYPE "core"."trigger_type_enum"');
    await queryRunner.query(
      'ALTER TYPE "core"."trigger_type_enum_old" RENAME TO "trigger_type_enum"',
    );
  }
}
