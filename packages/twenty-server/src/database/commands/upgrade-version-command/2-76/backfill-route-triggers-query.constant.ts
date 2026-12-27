// The route of each logic function that has no route trigger row yet, frozen here.
// $1 is the last logic function id of the previous page, $2 the page size
export const FIND_LOGIC_FUNCTION_ROUTES_WITHOUT_TRIGGER_ROW_PAGE_QUERY = `
SELECT
  "logicFunction".id AS "logicFunctionId",
  "logicFunction"."workspaceId",
  "logicFunction"."universalIdentifier" AS "logicFunctionUniversalIdentifier",
  "logicFunction"."applicationId",
  application."universalIdentifier" AS "applicationUniversalIdentifier",
  "logicFunction"."httpRouteTriggerSettings" AS settings
FROM "core"."logicFunction" "logicFunction"
JOIN "core"."application" application ON application.id = "logicFunction"."applicationId"
WHERE "logicFunction"."deletedAt" IS NULL
  AND jsonb_typeof("logicFunction"."httpRouteTriggerSettings") = 'object'
  AND NOT EXISTS (
    SELECT 1 FROM "core"."trigger" "trigger"
    WHERE "trigger"."logicFunctionId" = "logicFunction".id AND "trigger".type::text = 'ROUTE'
  )
  AND "logicFunction".id > $1
ORDER BY "logicFunction".id
LIMIT $2
`;

// Each active workflow version started by a webhook whose workflow has no trigger row yet, frozen here.
// $1 is the last version id of the previous page, $2 the page size
export const FIND_ACTIVE_WEBHOOK_WORKFLOW_VERSIONS_WITHOUT_TRIGGER_ROW_PAGE_QUERY = `
SELECT
  "workflowVersion".id AS "workflowVersionId",
  "workflowVersion"."workspaceId",
  "workflowVersion"."universalIdentifier" AS "workflowVersionUniversalIdentifier",
  "workflowVersion"."applicationId" = workflow."applicationId" AS "isOwnedByWorkflowApplication",
  COALESCE(jsonb_typeof("workflowVersion".triggers -> 0 -> 'settings') = 'object', false) AS "hasSettings",
  workflow.id AS "workflowId",
  workflow."universalIdentifier" AS "workflowUniversalIdentifier",
  workflow."applicationId",
  application."universalIdentifier" AS "applicationUniversalIdentifier"
FROM "core"."workflowVersion" "workflowVersion"
JOIN "core"."workflow" workflow
  ON workflow.id = "workflowVersion"."coreWorkflowId"
  AND workflow."workspaceId" = "workflowVersion"."workspaceId"
JOIN "core"."application" application ON application.id = workflow."applicationId"
WHERE "workflowVersion".status = 'ACTIVE'
  AND jsonb_typeof("workflowVersion".triggers) = 'array'
  AND "workflowVersion".triggers -> 0 ->> 'type' = 'WEBHOOK'
  AND NOT EXISTS (
    SELECT 1 FROM "core"."trigger" "trigger" WHERE "trigger"."workflowId" = workflow.id
  )
  AND "workflowVersion".id > $1
ORDER BY "workflowVersion".id
LIMIT $2
`;

// $1 holds the rows to insert. Identifiers are derived from the target, so a second run inserts nothing
export const INSERT_ROUTE_TRIGGERS_QUERY = `
WITH inserted AS (
  INSERT INTO "core"."trigger" (
    "workspaceId", "universalIdentifier", "applicationId", type, settings,
    "isActive", "logicFunctionId", "workflowId", "targetSettings"
  )
  SELECT
    "workspaceId", "universalIdentifier", "applicationId", type::"core"."trigger_type_enum", settings,
    true, "logicFunctionId", "workflowId", "targetSettings"
  FROM jsonb_to_recordset($1::jsonb) AS "newTrigger"(
    "workspaceId" uuid, "universalIdentifier" uuid, "applicationId" uuid, type text,
    settings jsonb, "logicFunctionId" uuid, "workflowId" uuid, "targetSettings" jsonb
  )
  ON CONFLICT ("workspaceId", "universalIdentifier") DO NOTHING
  RETURNING "workspaceId"
)
SELECT "workspaceId", COUNT(*)::int AS "triggerCount" FROM inserted GROUP BY "workspaceId"
`;
