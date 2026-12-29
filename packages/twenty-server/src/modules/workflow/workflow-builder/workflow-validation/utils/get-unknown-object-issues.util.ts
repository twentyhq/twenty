import { isDefined } from 'twenty-shared/utils';
import {
  getClosestCandidates,
  type WorkflowValidationIssue,
  type WorkflowValidationIssueCode,
} from 'twenty-shared/workflow';

export const getUnknownObjectIssues = ({
  code,
  objectName,
  targetedBy,
  stepId,
  path,
  valueSuffix = '',
  userFriendlyMessage,
  objectIdByNameSingular,
}: {
  code: Extract<
    WorkflowValidationIssueCode,
    'OBJECT_NOT_FOUND' | 'INVALID_SETTING_VALUE'
  >;
  objectName: string;
  targetedBy: string;
  valueSuffix?: string;
  objectIdByNameSingular: Record<string, string>;
} & Pick<
  WorkflowValidationIssue,
  'stepId' | 'path' | 'userFriendlyMessage'
>): WorkflowValidationIssue[] => {
  if (isDefined(objectIdByNameSingular[objectName])) {
    return [];
  }

  return [
    {
      severity: 'error',
      code,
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
};
