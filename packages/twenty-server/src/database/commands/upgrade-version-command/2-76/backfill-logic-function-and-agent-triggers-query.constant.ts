// Same rows as deriveUniversalFlatTriggersFromLogicFunction and deriveUniversalFlatTriggersFromAgent, frozen here.
// A trigger whose object, fields or event resolve to nothing gets no row, like one that keeps a text condition without a tree.
export const BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY = `
WITH "legacyTrigger" AS (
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
"databaseEvent" AS (
  SELECT
    "legacyTrigger".*,
    split_part("legacyTrigger".settings ->> 'eventName', '.', 1) AS "objectName",
    split_part("legacyTrigger".settings ->> 'eventName', '.', 2) AS action,
    COALESCE(jsonb_typeof("legacyTrigger".settings -> 'conditionTree') = 'object', false) AS "hasConditionTree",
    CASE
      WHEN jsonb_typeof("legacyTrigger".settings -> 'updatedFields') = 'array'
        AND split_part("legacyTrigger".settings ->> 'eventName', '.', 2) IN ('*', 'updated', 'upserted')
      THEN "legacyTrigger".settings -> 'updatedFields'
      ELSE '[]'::jsonb
    END AS "watchedFieldNames"
  FROM "legacyTrigger"
  WHERE "legacyTrigger".type = 'DATABASE_EVENT'
    AND "legacyTrigger".settings ->> 'eventName'
      ~ '^[^.]+[.]([*]|created|updated|upserted|deleted|destroyed|restored)$'
    AND (
      jsonb_typeof("legacyTrigger".settings -> 'conditionTree') = 'object'
      OR COALESCE("legacyTrigger".settings ->> 'condition', '') = ''
    )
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
    )
    OR (
      "objectMetadata".id IS NOT NULL
      AND (
        jsonb_array_length("databaseEvent"."watchedFieldNames") = 0
        OR watched.ids IS NOT NULL
      )
    )
),
"newTrigger" AS (
  SELECT
    "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue",
    type, "isActive", "targetSettings", settings
  FROM "legacyTrigger"
  WHERE type = 'CRON'
    AND settings ->> 'pattern' IS NOT NULL
  UNION ALL
  SELECT
    "legacyTrigger"."workspaceId", "legacyTrigger"."applicationId", "logicFunctionId", "agentId",
    "identifierValue", type, "isActive", "targetSettings",
    jsonb_build_object('eventUniversalIdentifier', "eventMetadata"."universalIdentifier")
  FROM "legacyTrigger"
  JOIN "core"."eventMetadata" "eventMetadata"
    ON "eventMetadata"."workspaceId" = "legacyTrigger"."workspaceId"
    AND "eventMetadata"."applicationId" = "legacyTrigger"."applicationId"
    AND "eventMetadata"."universalIdentifier"::text
      = "legacyTrigger".settings ->> 'eventUniversalIdentifier'
  WHERE type = 'APP_EVENT'
  UNION ALL
  SELECT
    "workspaceId", "applicationId", "logicFunctionId", "agentId", "identifierValue",
    type, "isActive", "targetSettings",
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
  FROM "resolvedDatabaseEvent"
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
