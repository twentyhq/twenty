import { type QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { type FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

const SYNC_OVERRIDE_ENTRY_FUNCTION = `
  CREATE OR REPLACE FUNCTION "core"."syncCommandMenuItemAvailabilityOverrideEntry"("newEntry" jsonb, "oldEntry" jsonb)
  RETURNS jsonb LANGUAGE plpgsql AS $function$
  DECLARE
    "nativePageKey" text;
  BEGIN
    IF jsonb_typeof("newEntry") IS DISTINCT FROM 'object' THEN
      RETURN "newEntry";
    END IF;

    IF "newEntry" ->> 'availabilityObjectMetadataId' IS NOT NULL
      AND ("newEntry" -> 'availabilityObjectMetadataId') IS DISTINCT FROM ("oldEntry" -> 'availabilityObjectMetadataId') THEN
      RETURN "newEntry" || '{"availabilityNativePageKey": null, "availabilityCoreObjectName": null}'::jsonb;
    END IF;

    IF "newEntry" ? 'availabilityNativePageKey'
      AND ("newEntry" -> 'availabilityNativePageKey') IS DISTINCT FROM ("oldEntry" -> 'availabilityNativePageKey') THEN
      "nativePageKey" := "newEntry" ->> 'availabilityNativePageKey';
    ELSIF NOT "newEntry" ? 'availabilityCoreObjectName' AND "oldEntry" ? 'availabilityCoreObjectName' THEN
      RETURN "newEntry" - 'availabilityNativePageKey';
    ELSIF "newEntry" ? 'availabilityCoreObjectName' THEN
      IF "newEntry" ? 'availabilityNativePageKey'
        AND ("newEntry" -> 'availabilityCoreObjectName') IS NOT DISTINCT FROM ("oldEntry" -> 'availabilityCoreObjectName') THEN
        "nativePageKey" := "newEntry" ->> 'availabilityNativePageKey';
      ELSE
        "nativePageKey" := CASE
          WHEN "newEntry" ->> 'availabilityCoreObjectName' IN ('workflow', 'workflows') THEN 'workflows'
          WHEN "newEntry" ->> 'availabilityCoreObjectName' = 'agents' THEN 'agents'
        END;
      END IF;
    ELSIF "newEntry" ? 'availabilityNativePageKey' THEN
      "nativePageKey" := "newEntry" ->> 'availabilityNativePageKey';
    ELSE
      RETURN "newEntry";
    END IF;

    RETURN "newEntry" || jsonb_build_object(
      'availabilityNativePageKey', "nativePageKey",
      'availabilityCoreObjectName', CASE "nativePageKey" WHEN 'workflows' THEN 'workflow' END
    );
  END
  $function$`;

const SYNC_FUNCTION = `
  CREATE OR REPLACE FUNCTION "core"."syncCommandMenuItemAvailabilityNativePageKey"()
  RETURNS trigger LANGUAGE plpgsql AS $function$
  DECLARE
    "previousOverrides" jsonb := CASE WHEN TG_OP = 'UPDATE' THEN OLD."overrides" END;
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

    IF jsonb_typeof(NEW."overrides") = 'object' AND NEW."overrides" <> '{}'::jsonb THEN
      IF NEW."overrides" ? 'availabilityCoreObjectName' OR NEW."overrides" ? 'availabilityNativePageKey' THEN
        NEW."overrides" := NULLIF(
          "core"."syncCommandMenuItemAvailabilityOverrideEntry"(NEW."overrides", "previousOverrides"),
          '{}'::jsonb
        );
      ELSE
        NEW."overrides" := (
          SELECT jsonb_object_agg("author", "syncedEntry")
          FROM (
            SELECT
              "author",
              "core"."syncCommandMenuItemAvailabilityOverrideEntry"(
                "entry",
                CASE
                  WHEN "previousOverrides" ? 'availabilityCoreObjectName' OR "previousOverrides" ? 'availabilityNativePageKey'
                    THEN "previousOverrides"
                  ELSE "previousOverrides" -> "author"
                END
              ) AS "syncedEntry"
            FROM jsonb_each(NEW."overrides") AS "authoredOverride"("author", "entry")
          ) AS "syncedOverrides"
          WHERE "syncedEntry" <> '{}'::jsonb
        );
      END IF;
    END IF;

    RETURN NEW;
  END
  $function$`;

const restoreOverrideEntrySql = (entry: string) =>
  `CASE WHEN ${entry} ->> 'availabilityNativePageKey' = 'agents'
    THEN (${entry} - 'availabilityNativePageKey') || '{"availabilityCoreObjectName": "agents"}'::jsonb
    ELSE ${entry} - 'availabilityNativePageKey'
  END`;

@RegisteredInstanceCommand('2.66.0', 1796128625635)
export class AddCommandMenuItemAvailabilityNativePageKeyFastInstanceCommand
  implements FastInstanceCommand
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "core"."commandMenuItem" ADD COLUMN IF NOT EXISTS "availabilityNativePageKey" character varying',
    );
    await queryRunner.query(SYNC_OVERRIDE_ENTRY_FUNCTION);
    await queryRunner.query(SYNC_FUNCTION);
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
      'DROP FUNCTION IF EXISTS "core"."syncCommandMenuItemAvailabilityOverrideEntry"(jsonb, jsonb)',
    );
    await queryRunner.query(
      `UPDATE "core"."commandMenuItem" SET "availabilityCoreObjectName" = 'agents'
        WHERE "availabilityNativePageKey" = 'agents'`,
    );
    await queryRunner.query(
      `UPDATE "core"."commandMenuItem" SET "overrides" = CASE
        WHEN "overrides" ? 'availabilityCoreObjectName' OR "overrides" ? 'availabilityNativePageKey'
          THEN ${restoreOverrideEntrySql('"overrides"')}
        ELSE (
          SELECT jsonb_object_agg(
            "author",
            CASE
              WHEN jsonb_typeof("entry") = 'object' THEN ${restoreOverrideEntrySql('"entry"')}
              ELSE "entry"
            END
          )
          FROM jsonb_each("overrides") AS "authoredOverride"("author", "entry")
        )
      END
      WHERE jsonb_typeof("overrides") = 'object'
        AND strpos("overrides"::text, '"availabilityNativePageKey"') > 0`,
    );
    await queryRunner.query(
      'ALTER TABLE "core"."commandMenuItem" DROP COLUMN IF EXISTS "availabilityNativePageKey"',
    );
  }
}
