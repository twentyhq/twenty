// Frozen here as in 2-76; cron settings, stored trees, text conditions and routes, which SQL cannot check, come in as parameters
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
      ('APP_EVENT', "logicFunction"."appEventTriggerSettings"),
      ('ROUTE', "logicFunction"."httpRouteTriggerSettings")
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
    SELECT jsonb_agg(to_jsonb("watchedField".id) ORDER BY "watchedField".position) AS ids
    FROM (
      SELECT "fieldMetadata".id, MIN("watchedFieldName".position) AS position
      FROM jsonb_array_elements_text("databaseEvent"."watchedFieldNames")
        WITH ORDINALITY AS "watchedFieldName"(name, position)
      JOIN "core"."fieldMetadata" "fieldMetadata"
        ON "fieldMetadata"."objectMetadataId" = "objectMetadata".id
        AND "fieldMetadata"."workspaceId" = "databaseEvent"."workspaceId"
        AND CASE
          WHEN "fieldMetadata".type::text NOT IN ('RELATION', 'MORPH_RELATION')
          THEN "watchedFieldName".name = "fieldMetadata".name
          -- 2.76 matched a relation by its own name as well as by its join column
          ELSE "fieldMetadata".settings ->> 'relationType' = 'MANY_TO_ONE'
            AND "fieldMetadata"."relationTargetObjectMetadataId" IS NOT NULL
            AND "watchedFieldName".name IN ("fieldMetadata".name, "fieldMetadata".name || 'Id')
        END
      GROUP BY "fieldMetadata".id
    ) "watchedField"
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

export const FIND_LEGACY_ROUTE_TRIGGERS_QUERY = `
WITH ${LEGACY_TRIGGER_CTES}
SELECT
  "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue",
  type, "isActive", "targetSettings", settings
FROM "keyedLegacyTrigger"
WHERE type = 'ROUTE' AND "logicFunctionId" IS NOT NULL
`;

// A condition names active fields only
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

// Only a row older than its function or agent is rewritten: any other may hold ids of objects or fields renamed since
export const RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY = `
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
  FROM jsonb_to_recordset($3::jsonb) AS derived(
    "workspaceId" uuid, "applicationId" uuid, "logicFunctionId" uuid, "agentId" uuid,
    "identifierValue" text, type text, "isActive" boolean, "targetSettings" jsonb, settings jsonb
  )
),
"expectedTrigger" AS (
  SELECT
    "newTrigger".*,
    uuid_generate_v5(application."universalIdentifier", 'trigger:' || "newTrigger"."identifierValue")
      AS "universalIdentifier"
  FROM "newTrigger"
  JOIN "core"."application" application ON application.id = "newTrigger"."applicationId"
),
"legacyTriggerIdentifier" AS (
  SELECT
    "keyedLegacyTrigger"."workspaceId",
    uuid_generate_v5(application."universalIdentifier", 'trigger:' || "keyedLegacyTrigger"."identifierValue")
      AS "universalIdentifier"
  FROM "keyedLegacyTrigger"
  JOIN "core"."application" application ON application.id = "keyedLegacyTrigger"."applicationId"
),
"derivedTrigger" AS (
  SELECT
    "trigger".id,
    "trigger"."workspaceId",
    "trigger"."universalIdentifier",
    "trigger".type::text AS type,
    "trigger".settings,
    "trigger"."isActive",
    "trigger"."targetSettings",
    COALESCE("logicFunction"."updatedAt", agent."updatedAt") > "trigger"."updatedAt" AS "isOlderThanTarget"
  FROM "core"."trigger" "trigger"
  LEFT JOIN "core"."logicFunction" "logicFunction" ON "logicFunction".id = "trigger"."logicFunctionId"
  LEFT JOIN "core"."agent" agent ON agent.id = "trigger"."agentId"
  WHERE "trigger"."logicFunctionId" IS NOT NULL OR "trigger"."agentId" IS NOT NULL
),
inserted AS (
  INSERT INTO "core"."trigger" (
    "workspaceId", "universalIdentifier", "applicationId", type, settings,
    "isActive", "logicFunctionId", "agentId", "targetSettings"
  )
  SELECT
    "expectedTrigger"."workspaceId",
    "expectedTrigger"."universalIdentifier",
    "expectedTrigger"."applicationId",
    "expectedTrigger".type::"core"."trigger_type_enum",
    "expectedTrigger".settings,
    "expectedTrigger"."isActive",
    "expectedTrigger"."logicFunctionId",
    "expectedTrigger"."agentId",
    "expectedTrigger"."targetSettings"
  FROM "expectedTrigger"
  ON CONFLICT ("workspaceId", "universalIdentifier") DO NOTHING
  RETURNING "workspaceId"
),
updated AS (
  UPDATE "core"."trigger" "trigger"
  SET
    type = "expectedTrigger".type::"core"."trigger_type_enum",
    settings = "expectedTrigger".settings,
    "isActive" = "expectedTrigger"."isActive",
    "targetSettings" = "expectedTrigger"."targetSettings",
    "updatedAt" = now()
  FROM "derivedTrigger"
  JOIN "expectedTrigger"
    ON "expectedTrigger"."workspaceId" = "derivedTrigger"."workspaceId"
    AND "expectedTrigger"."universalIdentifier" = "derivedTrigger"."universalIdentifier"
  WHERE "trigger".id = "derivedTrigger".id
    AND "derivedTrigger"."isOlderThanTarget"
    AND (
      "derivedTrigger".type <> "expectedTrigger".type
      OR "derivedTrigger".settings <> "expectedTrigger".settings
      OR "derivedTrigger"."isActive" <> "expectedTrigger"."isActive"
      OR COALESCE("derivedTrigger"."targetSettings", 'null'::jsonb)
        <> COALESCE("expectedTrigger"."targetSettings", 'null'::jsonb)
    )
  RETURNING "trigger"."workspaceId"
),
deleted AS (
  DELETE FROM "core"."trigger" "trigger"
  USING "derivedTrigger"
  WHERE "trigger".id = "derivedTrigger".id
    AND NOT EXISTS (
      SELECT 1 FROM "expectedTrigger"
      WHERE "expectedTrigger"."workspaceId" = "derivedTrigger"."workspaceId"
        AND "expectedTrigger"."universalIdentifier" = "derivedTrigger"."universalIdentifier"
    )
    AND (
      "derivedTrigger"."isOlderThanTarget"
      OR NOT EXISTS (
        SELECT 1 FROM "legacyTriggerIdentifier"
        WHERE "legacyTriggerIdentifier"."workspaceId" = "derivedTrigger"."workspaceId"
          AND "legacyTriggerIdentifier"."universalIdentifier" = "derivedTrigger"."universalIdentifier"
      )
    )
  RETURNING "trigger"."workspaceId"
)
SELECT "workspaceId", 'inserted' AS change, COUNT(*)::int AS "triggerCount" FROM inserted GROUP BY "workspaceId"
UNION ALL
SELECT "workspaceId", 'updated', COUNT(*)::int FROM updated GROUP BY "workspaceId"
UNION ALL
SELECT "workspaceId", 'deleted', COUNT(*)::int FROM deleted GROUP BY "workspaceId"
`;

export const FIND_LEGACY_TRIGGERS_WITHOUT_ROW_QUERY = `
WITH ${LEGACY_TRIGGER_CTES},
"legacyTriggerWithoutRow" AS (
  SELECT
    "keyedLegacyTrigger"."workspaceId",
    CASE
      WHEN "keyedLegacyTrigger".type = 'CRON' THEN 'its cron settings are invalid'
      WHEN "keyedLegacyTrigger".type = 'APP_EVENT' THEN 'its application declares no such event'
      WHEN "keyedLegacyTrigger".type = 'ROUTE' AND "keyedLegacyTrigger"."logicFunctionId" IS NOT NULL
      THEN 'no request can match its route'
      WHEN "keyedLegacyTrigger".type <> 'DATABASE_EVENT' THEN 'its type is unknown'
      WHEN COALESCE(jsonb_typeof("keyedLegacyTrigger".settings -> 'conditionTree'), 'null') = 'null'
        AND COALESCE("keyedLegacyTrigger".settings ->> 'condition', '') <> ''
      THEN 'its text condition does not compile'
      ELSE 'its object, watched fields or condition tree resolve to nothing'
    END AS reason
  FROM "keyedLegacyTrigger"
  JOIN "core"."application" application ON application.id = "keyedLegacyTrigger"."applicationId"
  WHERE NOT EXISTS (
    SELECT 1 FROM "core"."trigger" "trigger"
    WHERE "trigger"."workspaceId" = "keyedLegacyTrigger"."workspaceId"
      AND "trigger"."universalIdentifier" = uuid_generate_v5(
        application."universalIdentifier", 'trigger:' || "keyedLegacyTrigger"."identifierValue"
      )
  )
)
SELECT
  reason,
  COUNT(*)::int AS "triggerCount",
  COUNT(DISTINCT "workspaceId")::int AS "workspaceCount",
  (array_agg(DISTINCT "workspaceId"::text))[1:$1] AS "workspaceIds"
FROM "legacyTriggerWithoutRow"
GROUP BY reason
ORDER BY reason
`;
