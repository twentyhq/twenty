import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

// Pods that booted before this command cannot see the new column, so the database keeps both columns in sync for every writer.
const SYNC_AVAILABILITY_NATIVE_PAGE_KEY_FUNCTION = `
  CREATE OR REPLACE FUNCTION "core"."syncCommandMenuItemAvailabilityNativePageKey"()
  RETURNS trigger LANGUAGE plpgsql AS $function$
  BEGIN
    IF TG_OP = 'INSERT' THEN
      IF NEW."availabilityNativePageKey" IS NULL THEN
        NEW."availabilityNativePageKey" := CASE NEW."availabilityCoreObjectName" WHEN 'workflow' THEN 'workflows' END;
      ELSIF NEW."availabilityCoreObjectName" IS NULL THEN
        NEW."availabilityCoreObjectName" := CASE NEW."availabilityNativePageKey" WHEN 'workflows' THEN 'workflow' END;
      END IF;
    ELSIF NEW."availabilityCoreObjectName" IS DISTINCT FROM OLD."availabilityCoreObjectName" THEN
      NEW."availabilityNativePageKey" := CASE NEW."availabilityCoreObjectName" WHEN 'workflow' THEN 'workflows' END;
    ELSIF NEW."availabilityNativePageKey" IS DISTINCT FROM OLD."availabilityNativePageKey" THEN
      NEW."availabilityCoreObjectName" := CASE NEW."availabilityNativePageKey" WHEN 'workflows' THEN 'workflow' END;
    END IF;

    RETURN NEW;
  END
  $function$`;

@RegisteredInstanceCommand('2.66.0', 1796128625635)
export class AddCommandMenuItemAvailabilityNativePageKeyFastInstanceCommand
  implements FastInstanceCommand
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."commandMenuItem" ADD COLUMN IF NOT EXISTS "availabilityNativePageKey" character varying',
    );
    await queryRunner.query(SYNC_AVAILABILITY_NATIVE_PAGE_KEY_FUNCTION);
    await queryRunner.query(
      'DROP TRIGGER IF EXISTS "syncCommandMenuItemAvailabilityNativePageKey" ON "core"."commandMenuItem"',
    );
    await queryRunner.query(
      `CREATE TRIGGER "syncCommandMenuItemAvailabilityNativePageKey"
        BEFORE INSERT OR UPDATE ON "core"."commandMenuItem"
        FOR EACH ROW EXECUTE FUNCTION "core"."syncCommandMenuItemAvailabilityNativePageKey"()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP TRIGGER IF EXISTS "syncCommandMenuItemAvailabilityNativePageKey" ON "core"."commandMenuItem"',
    );
    await queryRunner.query(
      'DROP FUNCTION IF EXISTS "core"."syncCommandMenuItemAvailabilityNativePageKey"()',
    );
    await queryRunner.query(
      'ALTER TABLE "core"."commandMenuItem" DROP COLUMN IF EXISTS "availabilityNativePageKey"',
    );
  }
}
