import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.76.0', 1798380788565)
export class AddTriggerTableFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE TYPE "core"."trigger_type_enum" AS ENUM(\'CRON\', \'DATABASE_EVENT\', \'APP_EVENT\')');
    await queryRunner.query('CREATE TABLE "core"."trigger" ("workspaceId" uuid NOT NULL, "universalIdentifier" uuid NOT NULL, "applicationId" uuid NOT NULL, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "core"."trigger_type_enum" NOT NULL, "settings" jsonb NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "logicFunctionId" uuid, "agentId" uuid, "workflowId" uuid, "targetSettings" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_trigger_single_target" CHECK ((("logicFunctionId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("workflowId" IS NOT NULL)::int) = 1), CONSTRAINT "PK_fc6b3cbbe199d89c002831e03e8" PRIMARY KEY ("id"))');
    await queryRunner.query('CREATE UNIQUE INDEX "IDX_6d21cd06a6835dc455c2efb09a" ON "core"."trigger" ("workspaceId", "universalIdentifier") ');
    await queryRunner.query('CREATE INDEX "IDX_TRIGGER_WORKFLOW_ID" ON "core"."trigger" ("workflowId") ');
    await queryRunner.query('CREATE INDEX "IDX_TRIGGER_AGENT_ID" ON "core"."trigger" ("agentId") ');
    await queryRunner.query('CREATE INDEX "IDX_TRIGGER_LOGIC_FUNCTION_ID" ON "core"."trigger" ("logicFunctionId") ');
    await queryRunner.query('CREATE INDEX "IDX_TRIGGER_APPLICATION_ID" ON "core"."trigger" ("applicationId") ');
    await queryRunner.query('ALTER TABLE "core"."trigger" ADD CONSTRAINT "FK_affd5ef5b0676241efe5b985db5" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."trigger" ADD CONSTRAINT "FK_aa5c0272894a7674aa683c64553" FOREIGN KEY ("applicationId") REFERENCES "core"."application"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."trigger" ADD CONSTRAINT "FK_eaaec4f7ab24ca31ef75db55b02" FOREIGN KEY ("logicFunctionId") REFERENCES "core"."logicFunction"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."trigger" ADD CONSTRAINT "FK_d74c388604d76bbb8c4eb26f51a" FOREIGN KEY ("agentId") REFERENCES "core"."agent"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."trigger" ADD CONSTRAINT "FK_a8efca9c6b39e0fe010dfe1ade8" FOREIGN KEY ("workflowId") REFERENCES "core"."workflow"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."trigger" DROP CONSTRAINT "FK_a8efca9c6b39e0fe010dfe1ade8"');
    await queryRunner.query('ALTER TABLE "core"."trigger" DROP CONSTRAINT "FK_d74c388604d76bbb8c4eb26f51a"');
    await queryRunner.query('ALTER TABLE "core"."trigger" DROP CONSTRAINT "FK_eaaec4f7ab24ca31ef75db55b02"');
    await queryRunner.query('ALTER TABLE "core"."trigger" DROP CONSTRAINT "FK_aa5c0272894a7674aa683c64553"');
    await queryRunner.query('ALTER TABLE "core"."trigger" DROP CONSTRAINT "FK_affd5ef5b0676241efe5b985db5"');
    await queryRunner.query('DROP INDEX "core"."IDX_TRIGGER_APPLICATION_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_TRIGGER_LOGIC_FUNCTION_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_TRIGGER_AGENT_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_TRIGGER_WORKFLOW_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_6d21cd06a6835dc455c2efb09a"');
    await queryRunner.query('DROP TABLE "core"."trigger"');
    await queryRunner.query('DROP TYPE "core"."trigger_type_enum"');
  }
}
