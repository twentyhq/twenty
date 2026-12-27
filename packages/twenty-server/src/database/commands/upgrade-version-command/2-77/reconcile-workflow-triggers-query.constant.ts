// A row survives only when the active version of its workflow is the one it was derived from
// and still states a trigger of its type. Any other row is stale or orphan
export const DELETE_WORKFLOW_TRIGGERS_OFF_ACTIVE_VERSION_QUERY = `
WITH deleted AS (
  DELETE FROM "core"."trigger" "trigger"
  WHERE "trigger"."workflowId" IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM "core"."workflowVersion" "workflowVersion"
      WHERE "workflowVersion"."coreWorkflowId" = "trigger"."workflowId"
        AND "workflowVersion"."workspaceId" = "trigger"."workspaceId"
        AND "workflowVersion".status = 'ACTIVE'
        AND "workflowVersion"."universalIdentifier"::text
          = "trigger"."targetSettings" ->> 'workflowVersionUniversalIdentifier'
        AND "workflowVersion".triggers -> 0 ->> 'type' = "trigger".type::text
    )
  RETURNING "trigger"."workspaceId"
)
SELECT "workspaceId", COUNT(*)::int AS "triggerCount" FROM deleted GROUP BY "workspaceId"
`;

// The automated trigger of each active workflow version whose workflow has no trigger row, frozen here as in 2-76.
// $1 is the last version id of the previous page, $2 the page size
export const FIND_ACTIVE_WORKFLOW_VERSIONS_WITHOUT_TRIGGER_ROW_PAGE_QUERY = `
SELECT
  "workflowVersion".id AS "workflowVersionId",
  "workflowVersion"."workspaceId",
  "workflowVersion"."universalIdentifier" AS "workflowVersionUniversalIdentifier",
  "workflowVersion"."applicationId" = workflow."applicationId" AS "isOwnedByWorkflowApplication",
  workflow.id AS "workflowId",
  workflow."universalIdentifier" AS "workflowUniversalIdentifier",
  workflow."applicationId",
  application."universalIdentifier" AS "applicationUniversalIdentifier",
  "workflowVersion".triggers -> 0 ->> 'type' AS type,
  ("workflowVersion".triggers -> 0 -> 'settings') - 'outputSchema' AS settings
FROM "core"."workflowVersion" "workflowVersion"
JOIN "core"."workflow" workflow
  ON workflow.id = "workflowVersion"."coreWorkflowId"
  AND workflow."workspaceId" = "workflowVersion"."workspaceId"
JOIN "core"."application" application ON application.id = workflow."applicationId"
WHERE "workflowVersion".status = 'ACTIVE'
  AND jsonb_typeof("workflowVersion".triggers) = 'array'
  AND "workflowVersion".triggers -> 0 ->> 'type' IN ('CRON', 'DATABASE_EVENT', 'APP_EVENT')
  AND jsonb_typeof("workflowVersion".triggers -> 0 -> 'settings') = 'object'
  AND NOT EXISTS (
    SELECT 1 FROM "core"."trigger" "trigger" WHERE "trigger"."workflowId" = workflow.id
  )
  AND "workflowVersion".id > $1
ORDER BY "workflowVersion".id
LIMIT $2
`;

// $1 and $2 list workspace ids and object names, pair by pair
export const FIND_OBJECTS_BY_WORKSPACE_AND_NAME_QUERY = `
SELECT "objectMetadata".id, "objectMetadata"."workspaceId", "objectMetadata"."nameSingular"
FROM "core"."objectMetadata" "objectMetadata"
JOIN unnest($1::uuid[], $2::text[]) AS named("workspaceId", "nameSingular")
  ON named."workspaceId" = "objectMetadata"."workspaceId"
  AND named."nameSingular" = "objectMetadata"."nameSingular"
`;

// $1 lists object ids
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

// $1 and $2 list workspace ids and event universal identifiers, pair by pair
export const FIND_EVENTS_BY_WORKSPACE_AND_UNIVERSAL_IDENTIFIER_QUERY = `
SELECT "eventMetadata"."workspaceId", "eventMetadata"."universalIdentifier"
FROM "core"."eventMetadata" "eventMetadata"
JOIN unnest($1::uuid[], $2::text[]) AS named("workspaceId", "universalIdentifier")
  ON named."workspaceId" = "eventMetadata"."workspaceId"
  AND named."universalIdentifier" = "eventMetadata"."universalIdentifier"::text
JOIN "core"."application" application
  ON application.id = "eventMetadata"."applicationId" AND application."deletedAt" IS NULL
`;

// $1 holds the rows to insert. Identifiers are derived from the workflow, so a second run inserts nothing
export const INSERT_WORKFLOW_TRIGGERS_QUERY = `
WITH inserted AS (
  INSERT INTO "core"."trigger" (
    "workspaceId", "universalIdentifier", "applicationId", type, settings,
    "isActive", "workflowId", "targetSettings"
  )
  SELECT
    "workspaceId", "universalIdentifier", "applicationId", type::"core"."trigger_type_enum", settings,
    true, "workflowId", "targetSettings"
  FROM jsonb_to_recordset($1::jsonb) AS "newTrigger"(
    "workspaceId" uuid, "universalIdentifier" uuid, "applicationId" uuid, type text,
    settings jsonb, "workflowId" uuid, "targetSettings" jsonb
  )
  ON CONFLICT ("workspaceId", "universalIdentifier") DO NOTHING
  RETURNING "workspaceId"
)
SELECT "workspaceId", COUNT(*)::int AS "triggerCount" FROM inserted GROUP BY "workspaceId"
`;
