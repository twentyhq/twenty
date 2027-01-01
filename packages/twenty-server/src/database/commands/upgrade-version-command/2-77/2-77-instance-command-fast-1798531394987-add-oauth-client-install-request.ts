import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.77.0', 1798531394987)
export class AddOauthClientInstallRequestFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE TABLE "core"."oAuthClientInstallRequest" ("workspaceId" uuid NOT NULL, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "applicationRegistrationId" uuid NOT NULL, "userWorkspaceId" uuid NOT NULL, "declinedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f32ac76ed69c148cec9de1b4c50" PRIMARY KEY ("id"))');
    await queryRunner.query('CREATE INDEX "IDX_OAUTH_CLIENT_INSTALL_REQUEST_USER_WORKSPACE_ID" ON "core"."oAuthClientInstallRequest" ("userWorkspaceId") ');
    await queryRunner.query('CREATE INDEX "IDX_OAUTH_CLIENT_INSTALL_REQUEST_WORKSPACE_ID" ON "core"."oAuthClientInstallRequest" ("workspaceId") ');
    await queryRunner.query('CREATE UNIQUE INDEX "IDX_OAUTH_CLIENT_INSTALL_REQUEST_REGISTRATION_MEMBER_UNIQUE" ON "core"."oAuthClientInstallRequest" ("applicationRegistrationId", "userWorkspaceId") ');
    await queryRunner.query('ALTER TABLE "core"."oAuthClientInstallRequest" ADD CONSTRAINT "FK_7ed796b7b19fbaa87babbf8b358" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."oAuthClientInstallRequest" ADD CONSTRAINT "FK_07435951ef231d087c27cf917d8" FOREIGN KEY ("applicationRegistrationId") REFERENCES "core"."applicationRegistration"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
    await queryRunner.query('ALTER TABLE "core"."oAuthClientInstallRequest" ADD CONSTRAINT "FK_cfcf7c9805007f77e57ed54cfa3" FOREIGN KEY ("userWorkspaceId") REFERENCES "core"."userWorkspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."oAuthClientInstallRequest" DROP CONSTRAINT "FK_cfcf7c9805007f77e57ed54cfa3"');
    await queryRunner.query('ALTER TABLE "core"."oAuthClientInstallRequest" DROP CONSTRAINT "FK_07435951ef231d087c27cf917d8"');
    await queryRunner.query('ALTER TABLE "core"."oAuthClientInstallRequest" DROP CONSTRAINT "FK_7ed796b7b19fbaa87babbf8b358"');
    await queryRunner.query('DROP INDEX "core"."IDX_OAUTH_CLIENT_INSTALL_REQUEST_REGISTRATION_MEMBER_UNIQUE"');
    await queryRunner.query('DROP INDEX "core"."IDX_OAUTH_CLIENT_INSTALL_REQUEST_WORKSPACE_ID"');
    await queryRunner.query('DROP INDEX "core"."IDX_OAUTH_CLIENT_INSTALL_REQUEST_USER_WORKSPACE_ID"');
    await queryRunner.query('DROP TABLE "core"."oAuthClientInstallRequest"');
  }
}
