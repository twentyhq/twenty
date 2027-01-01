import { sortItemsByApplication } from '@/applications/utils/sortItemsByApplication';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { getLogicFunctionLabel } from '@/logic-functions/utils/getLogicFunctionLabel';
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
    getLabel: getLogicFunctionLabel,
  });
