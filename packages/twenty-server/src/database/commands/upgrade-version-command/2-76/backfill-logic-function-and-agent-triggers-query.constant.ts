// The legacy triggers of logic functions and agents, and the row each one resolves to, frozen here.
// What SQL cannot decide comes in as parameters: cron settings, stored trees and text conditions are checked by the command.
const LEGACY_TRIGGER_CTES = `
"legacyTrigger" AS (
  SELECT
    "logicFunction"."workspaceId",
    "logicFunction"."applicationId",
    "logicFunction".id AS "logicFunctionId",
    NULL::uuid AS "agentId",
    "logicFunction"."universalIdentifier"::text || ':' || kind.type AS "identifierValue",
    kind.type,
    kind.settings,
    true AS "isActive",
    NULL::jsonb AS "targetSettings"
  FROM "core"."logicFunction" "logicFunction"
  CROSS JOIN LATERAL (
    VALUES
      ('CRON', "logicFunction"."cronTriggerSettings"),
      ('DATABASE_EVENT', "logicFunction"."databaseEventTriggerSettings"),
      ('APP_EVENT', "logicFunction"."appEventTriggerSettings")
  ) AS kind(type, settings)
  WHERE "logicFunction"."deletedAt" IS NULL
    AND jsonb_typeof(kind.settings) = 'object'
  UNION ALL
  SELECT
    agent."workspaceId",
    agent."applicationId",
    NULL::uuid,
    agent.id,
    agent."universalIdentifier"::text || ':' || (entry ->> 'id'),
    entry ->> 'type',
    entry -> 'settings',
    entry -> 'isActive' = 'true'::jsonb,
    jsonb_build_object('instructions', COALESCE(entry -> 'instructions', 'null'::jsonb))
      || CASE
        WHEN jsonb_typeof(entry -> 'conversation') = 'object'
        THEN jsonb_build_object('conversation', entry -> 'conversation')
        ELSE '{}'::jsonb
      END
  FROM "core"."agent" agent
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(agent.triggers) = 'array' THEN agent.triggers ELSE '[]'::jsonb END
  ) AS entry
  WHERE entry ->> 'id' IS NOT NULL
    AND jsonb_typeof(entry -> 'settings') = 'object'
),
"keyedLegacyTrigger" AS (
  SELECT
    "legacyTrigger".*,
    "legacyTrigger"."workspaceId"::text || ':' || "legacyTrigger"."identifierValue" AS "triggerKey",
    jsonb_build_object(
      'pattern', "legacyTrigger".settings -> 'pattern',
      'spreadMs', "legacyTrigger".settings -> 'spreadMs'
    )::text AS "cronSettingsKey"
  FROM "legacyTrigger"
),
"databaseEvent" AS (
  SELECT
    "keyedLegacyTrigger".*,
    split_part("keyedLegacyTrigger".settings ->> 'eventName', '.', 1) AS "objectName",
    split_part("keyedLegacyTrigger".settings ->> 'eventName', '.', 2) AS action,
    COALESCE(jsonb_typeof("keyedLegacyTrigger".settings -> 'conditionTree') = 'object', false) AS "hasConditionTree",
    CASE
      WHEN COALESCE(jsonb_typeof("keyedLegacyTrigger".settings -> 'conditionTree'), 'null') = 'null'
        AND jsonb_typeof("keyedLegacyTrigger".settings -> 'condition') = 'string'
        AND "keyedLegacyTrigger".settings ->> 'condition' <> ''
      THEN "keyedLegacyTrigger".settings ->> 'condition'
    END AS "textCondition",
    CASE
      WHEN jsonb_typeof("keyedLegacyTrigger".settings -> 'updatedFields') = 'array'
        AND split_part("keyedLegacyTrigger".settings ->> 'eventName', '.', 2) IN ('*', 'updated', 'upserted')
      THEN "keyedLegacyTrigger".settings -> 'updatedFields'
      ELSE '[]'::jsonb
    END AS "watchedFieldNames"
  FROM "keyedLegacyTrigger"
  WHERE "keyedLegacyTrigger".type = 'DATABASE_EVENT'
    AND "keyedLegacyTrigger".settings ->> 'eventName'
      ~ '^[^.]+[.]([*]|created|updated|upserted|deleted|destroyed|restored)$'
    -- An agent must name one object and one action
    AND (
      "keyedLegacyTrigger"."agentId" IS NULL
      OR "keyedLegacyTrigger".settings ->> 'eventName'
        ~ '^[a-z][a-zA-Z0-9]*[.](created|updated|upserted|deleted|destroyed|restored)$'
    )
    -- A tree that is no object can never be read
    AND COALESCE(jsonb_typeof("keyedLegacyTrigger".settings -> 'conditionTree'), 'null') IN ('object', 'null')
),
"resolvedDatabaseEvent" AS (
  SELECT
    "databaseEvent".*,
    "objectMetadata".id AS "objectMetadataId",
    watched.ids AS "watchedFieldMetadataIds"
  FROM "databaseEvent"
  LEFT JOIN "core"."objectMetadata" "objectMetadata"
    ON "objectMetadata"."workspaceId" = "databaseEvent"."workspaceId"
    AND "objectMetadata"."nameSingular" = "databaseEvent"."objectName"
  LEFT JOIN LATERAL (
    SELECT jsonb_agg(to_jsonb("fieldMetadata".id) ORDER BY "watchedFieldName".position) AS ids
    FROM jsonb_array_elements_text("databaseEvent"."watchedFieldNames")
      WITH ORDINALITY AS "watchedFieldName"(name, position)
    JOIN "core"."fieldMetadata" "fieldMetadata"
      ON "fieldMetadata"."objectMetadataId" = "objectMetadata".id
      AND "fieldMetadata"."workspaceId" = "databaseEvent"."workspaceId"
      AND "fieldMetadata".name = CASE
        WHEN "fieldMetadata".type::text NOT IN ('RELATION', 'MORPH_RELATION')
        THEN "watchedFieldName".name
        WHEN "fieldMetadata".settings ->> 'relationType' = 'MANY_TO_ONE'
          AND "fieldMetadata"."relationTargetObjectMetadataId" IS NOT NULL
          AND right("watchedFieldName".name, 2) = 'Id'
        THEN left("watchedFieldName".name, -2)
      END
  ) watched ON true
  WHERE (
      "databaseEvent"."objectName" = '*'
      AND jsonb_array_length("databaseEvent"."watchedFieldNames") = 0
      AND NOT "databaseEvent"."hasConditionTree"
      AND "databaseEvent"."textCondition" IS NULL
    )
    OR (
      "objectMetadata".id IS NOT NULL
      AND (
        jsonb_array_length("databaseEvent"."watchedFieldNames") = 0
        OR watched.ids IS NOT NULL
      )
    )
),
"databaseEventTrigger" AS (
  SELECT
    "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue", "triggerKey",
    type, "isActive", "targetSettings", "objectMetadataId", "textCondition",
    CASE WHEN "objectName" <> '*'
      THEN jsonb_build_object('objectMetadataId', "objectMetadataId") ELSE '{}'::jsonb END
    || CASE WHEN action <> '*'
      THEN jsonb_build_object('action', action) ELSE '{}'::jsonb END
    || CASE WHEN "watchedFieldMetadataIds" IS NOT NULL
      THEN jsonb_build_object('watchedFieldMetadataIds', "watchedFieldMetadataIds") ELSE '{}'::jsonb END
    || CASE WHEN jsonb_typeof(settings -> 'batchMode') = 'boolean'
      THEN jsonb_build_object('batchMode', settings -> 'batchMode') ELSE '{}'::jsonb END
    || CASE WHEN "hasConditionTree"
      THEN jsonb_build_object('conditionTree', settings -> 'conditionTree') ELSE '{}'::jsonb END
    AS settings
  FROM "resolvedDatabaseEvent"
)`;

export const FIND_LEGACY_CRON_TRIGGER_SETTINGS_QUERY = `
WITH ${LEGACY_TRIGGER_CTES}
SELECT DISTINCT
  "cronSettingsKey",
  settings -> 'pattern' AS pattern,
  settings -> 'spreadMs' AS "spreadMs"
FROM "keyedLegacyTrigger"
WHERE type = 'CRON'
`;

// $1 is the last key of the previous page, $2 the page size
export const FIND_LEGACY_TRIGGER_CONDITION_TREES_PAGE_QUERY = `
WITH ${LEGACY_TRIGGER_CTES}
SELECT "triggerKey", settings -> 'conditionTree' AS "conditionTree"
FROM "databaseEventTrigger"
WHERE settings ? 'conditionTree'
  AND "triggerKey" > $1
ORDER BY "triggerKey"
LIMIT $2
`;

export const FIND_LEGACY_TRIGGERS_WITH_TEXT_CONDITION_QUERY = `
WITH ${LEGACY_TRIGGER_CTES}
SELECT
  "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue",
  type, "isActive", "targetSettings", "objectMetadataId", "textCondition", settings
FROM "databaseEventTrigger"
WHERE "textCondition" IS NOT NULL
`;

// $1 lists object ids. A condition names active fields only
export const FIND_CONDITION_FIELDS_OF_OBJECTS_QUERY = `
SELECT
  "fieldMetadata"."objectMetadataId",
  "fieldMetadata".name,
  "fieldMetadata".type::text AS type,
  "fieldMetadata"."universalIdentifier",
  "fieldMetadata".settings ->> 'relationType' AS "relationType",
  "fieldMetadata"."relationTargetObjectMetadataId"
FROM "core"."fieldMetadata" "fieldMetadata"
WHERE "fieldMetadata"."objectMetadataId" = ANY($1::uuid[])
  AND "fieldMetadata"."isActive" IS NOT FALSE
`;

// $1: keys of invalid cron settings, $2: keys of triggers whose stored tree cannot be read,
// $3: the triggers whose text condition compiled, with their tree
export const BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY = `
WITH ${LEGACY_TRIGGER_CTES},
"newTrigger" AS (
  SELECT
    "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue",
    type, "isActive", "targetSettings", settings
  FROM "keyedLegacyTrigger"
  WHERE type = 'CRON'
    AND settings ->> 'pattern' IS NOT NULL
    AND "cronSettingsKey" <> ALL($1::text[])
  UNION ALL
  SELECT
    "keyedLegacyTrigger"."workspaceId", "keyedLegacyTrigger"."applicationId", "logicFunctionId", "agentId",
    "identifierValue", type, "isActive", "targetSettings",
    jsonb_build_object('eventUniversalIdentifier', "eventMetadata"."universalIdentifier")
  FROM "keyedLegacyTrigger"
  JOIN "core"."eventMetadata" "eventMetadata"
    ON "eventMetadata"."workspaceId" = "keyedLegacyTrigger"."workspaceId"
    AND "eventMetadata"."applicationId" = "keyedLegacyTrigger"."applicationId"
    AND "eventMetadata"."universalIdentifier"::text
      = "keyedLegacyTrigger".settings ->> 'eventUniversalIdentifier'
  WHERE type = 'APP_EVENT'
  UNION ALL
  SELECT
    "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue",
    type, "isActive", "targetSettings", settings
  FROM "databaseEventTrigger"
  WHERE "textCondition" IS NULL
    AND "triggerKey" <> ALL($2::text[])
  UNION ALL
  SELECT
    "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue",
    type, "isActive", "targetSettings", settings
  FROM jsonb_to_recordset($3::jsonb) AS compiled(
    "workspaceId" uuid, "applicationId" uuid, "logicFunctionId" uuid, "agentId" uuid,
    "identifierValue" text, type text, "isActive" boolean, "targetSettings" jsonb, settings jsonb
  )
),
inserted AS (
  INSERT INTO "core"."trigger" (
    "workspaceId", "universalIdentifier", "applicationId", type, settings,
    "isActive", "logicFunctionId", "agentId", "targetSettings"
  )
  SELECT
    "newTrigger"."workspaceId",
    uuid_generate_v5(application."universalIdentifier", 'trigger:' || "newTrigger"."identifierValue"),
    "newTrigger"."applicationId",
    "newTrigger".type::"core"."trigger_type_enum",
    "newTrigger".settings,
    "newTrigger"."isActive",
    "newTrigger"."logicFunctionId",
    "newTrigger"."agentId",
    "newTrigger"."targetSettings"
  FROM "newTrigger"
  JOIN "core"."application" application ON application.id = "newTrigger"."applicationId"
  ON CONFLICT ("workspaceId", "universalIdentifier") DO NOTHING
  RETURNING "workspaceId"
)
SELECT "workspaceId", COUNT(*)::int AS "triggerCount" FROM inserted GROUP BY "workspaceId"
`;
