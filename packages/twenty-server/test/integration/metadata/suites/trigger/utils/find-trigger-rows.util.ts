export type TriggerRow = {
  id: string;
  universalIdentifier: string;
  type: string;
  settings: Record<string, unknown>;
  isActive: boolean;
  targetSettings: Record<string, unknown> | null;
  updatedAt: Date;
};

const TRIGGER_ROW_COLUMNS = `"trigger".id, "trigger"."universalIdentifier", "trigger".type,
  "trigger".settings, "trigger"."isActive", "trigger"."targetSettings", "trigger"."updatedAt"`;

export const findTriggerRowsOfAgent = (
  agentId: string,
): Promise<TriggerRow[]> =>
  globalThis.testDataSource.query(
    `SELECT ${TRIGGER_ROW_COLUMNS} FROM core."trigger" "trigger"
     WHERE "trigger"."agentId" = $1 ORDER BY "trigger".type`,
    [agentId],
  );

export const findTriggerRowsOfWorkflow = (
  workflowId: string,
): Promise<TriggerRow[]> =>
  globalThis.testDataSource.query(
    `SELECT ${TRIGGER_ROW_COLUMNS} FROM core."trigger" "trigger"
     WHERE "trigger"."workflowId" = $1 ORDER BY "trigger".type`,
    [workflowId],
  );

export const findTriggerRowsOfApplication = (
  applicationUniversalIdentifier: string,
): Promise<(TriggerRow & { targetUniversalIdentifier: string })[]> =>
  globalThis.testDataSource.query(
    `SELECT ${TRIGGER_ROW_COLUMNS},
       COALESCE("logicFunction"."universalIdentifier", agent."universalIdentifier") AS "targetUniversalIdentifier"
     FROM core."trigger" "trigger"
     JOIN core."application" application ON application.id = "trigger"."applicationId"
     LEFT JOIN core."logicFunction" "logicFunction" ON "logicFunction".id = "trigger"."logicFunctionId"
     LEFT JOIN core."agent" agent ON agent.id = "trigger"."agentId"
     WHERE application."universalIdentifier" = $1
     ORDER BY "targetUniversalIdentifier", "trigger".type`,
    [applicationUniversalIdentifier],
  );
