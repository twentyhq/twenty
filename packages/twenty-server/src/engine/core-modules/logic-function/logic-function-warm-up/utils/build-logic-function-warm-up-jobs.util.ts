import { type WarmUpLogicFunctionJobData } from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';

export const buildLogicFunctionWarmUpJobs = ({
  workspaceId,
  applicationId,
  applicationUniversalIdentifier,
  logicFunctionUniversalIdentifiers,
}: {
  workspaceId: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
  logicFunctionUniversalIdentifiers: string[];
}): {
  data: WarmUpLogicFunctionJobData;
  workspaceId: string;
  applicationUniversalIdentifier: string;
}[] =>
  logicFunctionUniversalIdentifiers.map((logicFunctionUniversalIdentifier) => ({
    data: { workspaceId, applicationId, logicFunctionUniversalIdentifier },
    workspaceId,
    applicationUniversalIdentifier,
  }));
