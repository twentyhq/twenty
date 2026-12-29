// The row of a webhook is a route
const TRIGGER_TYPE_OF_WORKFLOW_VERSION = `CASE "workflowVersion".triggers -> 0 ->> 'type'
    WHEN 'WEBHOOK' THEN 'ROUTE'
    ELSE "workflowVersion".triggers -> 0 ->> 'type'
  END`;

// A row is identified by its workflow and its type, so one no active version of its type stands behind goes
export const DELETE_WORKFLOW_TRIGGERS_WITHOUT_ACTIVE_VERSION_QUERY = `
WITH deleted AS (
  DELETE FROM "core"."trigger" "trigger"
  WHERE "trigger"."workflowId" IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM "core"."workflowVersion" "workflowVersion"
      WHERE "workflowVersion"."coreWorkflowId" = "trigger"."workflowId"
        AND "workflowVersion"."workspaceId" = "trigger"."workspaceId"
        AND "workflowVersion".status = 'ACTIVE'
        AND jsonb_typeof("workflowVersion".triggers) = 'array'
        AND ${TRIGGER_TYPE_OF_WORKFLOW_VERSION} = "trigger".type::text
        AND jsonb_typeof("workflowVersion".triggers -> 0 -> 'settings') = 'object'
    )
  RETURNING "trigger"."workspaceId"
)
SELECT "workspaceId", COUNT(*)::int AS "triggerCount" FROM deleted GROUP BY "workspaceId"
`;

// $1 is the last version id of the previous page, $2 the page size
export const FIND_ACTIVE_WORKFLOW_VERSIONS_PAGE_QUERY = `
SELECT
  "workflowVersion".id AS "workflowVersionId",
  "workflowVersion"."workspaceId",
  "workflowVersion"."applicationId" = workflow."applicationId" AS "isOwnedByWorkflowApplication",
  workflow.id AS "workflowId",
  workflow."universalIdentifier" AS "workflowUniversalIdentifier",
  workflow."applicationId",
  application."universalIdentifier" AS "applicationUniversalIdentifier",
  ${TRIGGER_TYPE_OF_WORKFLOW_VERSION} AS type,
  ("workflowVersion".triggers -> 0 -> 'settings') - 'outputSchema' AS settings
FROM "core"."workflowVersion" "workflowVersion"
JOIN "core"."workflow" workflow
  ON workflow.id = "workflowVersion"."coreWorkflowId"
  AND workflow."workspaceId" = "workflowVersion"."workspaceId"
JOIN "core"."application" application ON application.id = workflow."applicationId"
WHERE "workflowVersion".status = 'ACTIVE'
  AND jsonb_typeof("workflowVersion".triggers) = 'array'
  AND "workflowVersion".triggers -> 0 ->> 'type' IN ('CRON', 'DATABASE_EVENT', 'APP_EVENT', 'WEBHOOK')
  AND jsonb_typeof("workflowVersion".triggers -> 0 -> 'settings') = 'object'
  AND "workflowVersion".id > $1
ORDER BY "workflowVersion".id
LIMIT $2
`;

export const FIND_OBJECTS_BY_WORKSPACE_AND_NAME_QUERY = `
SELECT "objectMetadata".id, "objectMetadata"."workspaceId", "objectMetadata"."nameSingular"
FROM "core"."objectMetadata" "objectMetadata"
JOIN unnest($1::uuid[], $2::text[]) AS named("workspaceId", "nameSingular")
  ON named."workspaceId" = "objectMetadata"."workspaceId"
  AND named."nameSingular" = "objectMetadata"."nameSingular"
`;

export const FIND_FIELDS_OF_OBJECTS_QUERY = `
SELECT
  "fieldMetadata".id,
  "fieldMetadata"."objectMetadataId",
  "fieldMetadata".name,
  "fieldMetadata".type::text AS type,
  "fieldMetadata"."universalIdentifier",
  "fieldMetadata"."isActive",
  "fieldMetadata".settings ->> 'relationType' AS "relationType",
  "fieldMetadata"."relationTargetObjectMetadataId"
FROM "core"."fieldMetadata" "fieldMetadata"
WHERE "fieldMetadata"."objectMetadataId" = ANY($1::uuid[])
`;

export const FIND_EVENTS_BY_WORKSPACE_AND_UNIVERSAL_IDENTIFIER_QUERY = `
SELECT "eventMetadata"."workspaceId", "eventMetadata"."universalIdentifier"
FROM "core"."eventMetadata" "eventMetadata"
JOIN unnest($1::uuid[], $2::text[]) AS named("workspaceId", "universalIdentifier")
  ON named."workspaceId" = "eventMetadata"."workspaceId"
  AND named."universalIdentifier" = "eventMetadata"."universalIdentifier"::text
JOIN "core"."application" application
  ON application.id = "eventMetadata"."applicationId" AND application."deletedAt" IS NULL
`;

// $1 holds the rows the active versions derive. Only a row that differs is written, so a second run writes nothing.
// A row an earlier build wrote names its version in its target settings, which nothing reads anymore
export const UPSERT_WORKFLOW_TRIGGERS_QUERY = `
WITH written AS (
  INSERT INTO "core"."trigger" AS "trigger" (
    "workspaceId", "universalIdentifier", "applicationId", type, settings,
    "isActive", "workflowId"
  )
  SELECT
    "workspaceId", "universalIdentifier", "applicationId", type::"core"."trigger_type_enum", settings,
    true, "workflowId"
  FROM jsonb_to_recordset($1::jsonb) AS "derivedTrigger"(
    "workspaceId" uuid, "universalIdentifier" uuid, "applicationId" uuid, type text,
    settings jsonb, "workflowId" uuid
  )
  ON CONFLICT ("workspaceId", "universalIdentifier") DO UPDATE
    SET settings = EXCLUDED.settings, "isActive" = true, "targetSettings" = NULL, "updatedAt" = now()
    WHERE "trigger".settings IS DISTINCT FROM EXCLUDED.settings
      OR NOT "trigger"."isActive"
      OR "trigger"."targetSettings" IS NOT NULL
  RETURNING "trigger"."workspaceId", ("trigger".xmax = 0) AS "isInserted"
)
SELECT
  "workspaceId",
  (COUNT(*) FILTER (WHERE "isInserted"))::int AS "insertedTriggerCount",
  (COUNT(*) FILTER (WHERE NOT "isInserted"))::int AS "updatedTriggerCount"
FROM written
GROUP BY "workspaceId"
`;

// $1 lists the workflows whose active version derives no row
export const DELETE_TRIGGERS_OF_WORKFLOWS_QUERY = `
WITH deleted AS (
  DELETE FROM "core"."trigger" "trigger"
  WHERE "trigger"."workflowId" = ANY($1::uuid[])
  RETURNING "trigger"."workspaceId"
)
SELECT "workspaceId", COUNT(*)::int AS "triggerCount" FROM deleted GROUP BY "workspaceId"
`;
