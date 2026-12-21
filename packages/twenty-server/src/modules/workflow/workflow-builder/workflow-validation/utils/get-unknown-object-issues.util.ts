import { isDefined } from 'twenty-shared/utils';
import {
  getClosestCandidates,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

export const getUnknownObjectIssues = ({
  objectName,
  targetedBy,
  stepId,
  path,
  valueSuffix = '',
  userFriendlyMessage,
  objectIdByNameSingular,
}: {
  objectName: string;
  targetedBy: string;
  valueSuffix?: string;
  objectIdByNameSingular: Record<string, string>;
} & Pick<
  WorkflowValidationIssue,
  'stepId' | 'path' | 'userFriendlyMessage'
>): WorkflowValidationIssue[] =>
  isDefined(objectIdByNameSingular[objectName])
    ? []
    : [
        {
          severity: 'error',
          code: 'INVALID_SETTING_VALUE',
          message: `${targetedBy} targets object "${objectName}" which does not exist in this workspace.`,
          userFriendlyMessage,
          stepId,
          path,
          hint: `Set ${path} to use the singular name of an object of this workspace, such as "company${valueSuffix}".`,
          suggestions: getClosestCandidates(
            objectName,
            Object.keys(objectIdByNameSingular),
          ).map((candidate) => `${candidate}${valueSuffix}`),
        },
      ];
