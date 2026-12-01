import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

const SYNC_AVAILABILITY_NATIVE_PAGE_KEY_FUNCTION = `
  CREATE OR REPLACE FUNCTION "core"."syncCommandMenuItemAvailabilityNativePageKey"()
  RETURNS trigger LANGUAGE plpgsql AS $function$
  BEGIN
    IF TG_OP = 'UPDATE'
      AND NEW."availabilityObjectMetadataId" IS NOT NULL
      AND NEW."availabilityObjectMetadataId" IS DISTINCT FROM OLD."availabilityObjectMetadataId" THEN
      NEW."availabilityNativePageKey" := NULL;
    ELSIF TG_OP = 'UPDATE'
      AND NEW."availabilityNativePageKey" IS DISTINCT FROM OLD."availabilityNativePageKey" THEN
      NULL;
    ELSIF NEW."availabilityNativePageKey" IS NULL
      OR (TG_OP = 'UPDATE' AND NEW."availabilityCoreObjectName" IS DISTINCT FROM OLD."availabilityCoreObjectName") THEN
      NEW."availabilityNativePageKey" := CASE
        WHEN NEW."availabilityCoreObjectName" IN ('workflow', 'workflows') THEN 'workflows'
        WHEN NEW."availabilityCoreObjectName" = 'agents' THEN 'agents'
      END;
    END IF;

    NEW."availabilityCoreObjectName" := CASE NEW."availabilityNativePageKey" WHEN 'workflows' THEN 'workflow' END;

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
