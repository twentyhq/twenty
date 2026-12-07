import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.70.0', 1796636945461)
export class AddConnectedAccountPrivacyFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."connectedAccount" ADD "isPrivate" boolean, ADD "createdByUserWorkspaceId" uuid',
    );
    // Same-type USING fills both columns without an UPDATE
    await queryRunner.query(
      `ALTER TABLE "core"."connectedAccount"
         ALTER COLUMN "isPrivate" TYPE boolean USING ("scope" = 'USER'),
         ALTER COLUMN "createdByUserWorkspaceId" TYPE uuid USING "userWorkspaceId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "core"."connectedAccount"
         ALTER COLUMN "isPrivate" SET DEFAULT true,
         ALTER COLUMN "isPrivate" SET NOT NULL,
         ALTER COLUMN "createdByUserWorkspaceId" SET NOT NULL`,
    );
    // Both columns default to private, so on insert the one that says shared was written explicitly
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION "core"."syncConnectedAccountPrivacy"()
      RETURNS trigger LANGUAGE plpgsql AS $function$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          IF NEW."scope" = 'WORKSPACE' OR NOT NEW."isPrivate" THEN
            NEW."scope" := 'WORKSPACE';
            NEW."isPrivate" := false;
          END IF;
          NEW."userWorkspaceId" := COALESCE(NEW."userWorkspaceId", NEW."createdByUserWorkspaceId");
          NEW."createdByUserWorkspaceId" := NEW."userWorkspaceId";
          RETURN NEW;
        END IF;
        IF NEW."isPrivate" IS DISTINCT FROM OLD."isPrivate" THEN
          NEW."scope" := CASE WHEN NEW."isPrivate" THEN 'USER' ELSE 'WORKSPACE' END;
        ELSIF NEW."scope" IS DISTINCT FROM OLD."scope" THEN
          NEW."isPrivate" := NEW."scope" = 'USER';
        END IF;
        IF NEW."createdByUserWorkspaceId" IS DISTINCT FROM OLD."createdByUserWorkspaceId" THEN
          NEW."userWorkspaceId" := NEW."createdByUserWorkspaceId";
        ELSIF NEW."userWorkspaceId" IS DISTINCT FROM OLD."userWorkspaceId" THEN
          NEW."createdByUserWorkspaceId" := NEW."userWorkspaceId";
        END IF;
        RETURN NEW;
      END;
      $function$;
    `);
    await queryRunner.query(
      `CREATE TRIGGER "syncConnectedAccountPrivacy"
       BEFORE INSERT OR UPDATE ON "core"."connectedAccount"
       FOR EACH ROW EXECUTE FUNCTION "core"."syncConnectedAccountPrivacy"()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP TRIGGER "syncConnectedAccountPrivacy" ON "core"."connectedAccount"',
    );
    await queryRunner.query(
      'DROP FUNCTION "core"."syncConnectedAccountPrivacy"()',
    );
    await queryRunner.query(
      `ALTER TABLE "core"."connectedAccount"
         DROP COLUMN "createdByUserWorkspaceId",
         DROP COLUMN "isPrivate"`,
    );
  }
}
