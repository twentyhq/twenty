import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798051963135)
export class AddWorkflowIdToRoleTargetFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."roleTarget" ADD "workflowId" uuid');
    await queryRunner.query('CREATE INDEX "IDX_ROLE_TARGET_WORKFLOW_ID" ON "core"."roleTarget" ("workflowId") ');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" ADD CONSTRAINT "IDX_ROLE_TARGET_UNIQUE_WORKFLOW" UNIQUE ("workspaceId", "workflowId")');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" ADD CONSTRAINT "FK_3d8fe59725e09147792aecf5cc9" FOREIGN KEY ("workflowId") REFERENCES "core"."workflow"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" DROP CONSTRAINT "CHK_role_target_single_entity"');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" ADD CONSTRAINT "CHK_role_target_single_entity" CHECK ((("agentId" IS NOT NULL)::int + ("userWorkspaceId" IS NOT NULL)::int + ("apiKeyId" IS NOT NULL)::int + ("webhookId" IS NOT NULL)::int + ("workflowId" IS NOT NULL)::int + ("targetApplicationId" IS NOT NULL)::int) = 1)');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DELETE FROM "core"."roleTarget" WHERE "workflowId" IS NOT NULL');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" DROP CONSTRAINT "CHK_role_target_single_entity"');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" ADD CONSTRAINT "CHK_role_target_single_entity" CHECK ((("agentId" IS NOT NULL)::int + ("userWorkspaceId" IS NOT NULL)::int + ("apiKeyId" IS NOT NULL)::int + ("webhookId" IS NOT NULL)::int + ("targetApplicationId" IS NOT NULL)::int) = 1)');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" DROP CONSTRAINT "FK_3d8fe59725e09147792aecf5cc9"');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" DROP CONSTRAINT "IDX_ROLE_TARGET_UNIQUE_WORKFLOW"');
    await queryRunner.query('DROP INDEX "core"."IDX_ROLE_TARGET_WORKFLOW_ID"');
    await queryRunner.query('ALTER TABLE "core"."roleTarget" DROP COLUMN "workflowId"');
  }
}
