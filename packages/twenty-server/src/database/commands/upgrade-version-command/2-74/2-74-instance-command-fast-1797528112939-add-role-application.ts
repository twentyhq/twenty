import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.74.0', 1797528112939)
export class AddRoleApplicationFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE "core"."roleApplication" ("workspaceId" uuid NOT NULL, "universalIdentifier" uuid NOT NULL, "applicationId" uuid NOT NULL, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "roleId" uuid NOT NULL, "authorizedApplicationId" uuid NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "IDX_ROLE_APPLICATION_ROLE_ID_AUTHORIZED_APPLICATION_ID_UNIQUE" UNIQUE ("roleId", "authorizedApplicationId"), CONSTRAINT "PK_923399e395c04736465c36458b3" PRIMARY KEY ("id"))',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "IDX_4644d623684618c4b068998578" ON "core"."roleApplication" ("workspaceId", "universalIdentifier") ',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_ROLE_APPLICATION_WORKSPACE_ID_ROLE_ID" ON "core"."roleApplication" ("workspaceId", "roleId") ',
    );
    // Existing users and API keys keep every app from the first request; agents never had app tools
    await queryRunner.query(
      'ALTER TABLE "core"."role" ADD "canAccessAllApplications" boolean NOT NULL DEFAULT true',
    );
    await queryRunner.query(
      'UPDATE "core"."role" SET "canAccessAllApplications" = false WHERE "canBeAssignedToAgents" = true AND "canBeAssignedToUsers" = false AND "canBeAssignedToApiKeys" = false',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."role" ALTER COLUMN "canAccessAllApplications" SET DEFAULT false',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" ADD CONSTRAINT "FK_af5a548b3e303a13a8835ba15ae" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" ADD CONSTRAINT "FK_f38804d8168f9e433665240bbfb" FOREIGN KEY ("applicationId") REFERENCES "core"."application"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" ADD CONSTRAINT "FK_b8593c45e07a836d50ed59225c1" FOREIGN KEY ("roleId") REFERENCES "core"."role"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" ADD CONSTRAINT "FK_cf49af0064eb9391f01d75e4a1a" FOREIGN KEY ("authorizedApplicationId") REFERENCES "core"."application"("id") ON DELETE CASCADE ON UPDATE NO ACTION',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" DROP CONSTRAINT "FK_cf49af0064eb9391f01d75e4a1a"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" DROP CONSTRAINT "FK_b8593c45e07a836d50ed59225c1"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" DROP CONSTRAINT "FK_f38804d8168f9e433665240bbfb"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."roleApplication" DROP CONSTRAINT "FK_af5a548b3e303a13a8835ba15ae"',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."role" DROP COLUMN "canAccessAllApplications"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_ROLE_APPLICATION_WORKSPACE_ID_ROLE_ID"',
    );
    await queryRunner.query(
      'DROP INDEX "core"."IDX_4644d623684618c4b068998578"',
    );
    await queryRunner.query('DROP TABLE "core"."roleApplication"');
  }
}
