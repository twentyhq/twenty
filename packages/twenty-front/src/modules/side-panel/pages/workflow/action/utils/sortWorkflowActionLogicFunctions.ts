import { sortItemsByApplication } from '@/applications/utils/sortItemsByApplication';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { type Application } from '~/generated-metadata/graphql';

type SortWorkflowActionLogicFunctionsArgs = {
  logicFunctions: LogicFunction[];
  installedApplications: Pick<Application, 'id' | 'createdAt'>[];
};

export const sortWorkflowActionLogicFunctions = ({
  logicFunctions,
  installedApplications,
}: SortWorkflowActionLogicFunctionsArgs): LogicFunction[] =>
  sortItemsByApplication({
    items: logicFunctions,
    installedApplications,
    getLabel: (logicFunction) =>
      logicFunction.workflowActionTriggerSettings?.label ?? logicFunction.name,
  });
