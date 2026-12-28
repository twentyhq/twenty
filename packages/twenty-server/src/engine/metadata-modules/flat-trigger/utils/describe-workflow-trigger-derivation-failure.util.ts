import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type StepFilter } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';
import {
  type StepFilterConversionFailure,
  type WorkflowValidationIssueCode,
} from 'twenty-shared/workflow';

import {
  type WorkflowAutomatedTrigger,
  type WorkflowTriggerDerivationFailure,
} from 'src/engine/metadata-modules/flat-trigger/types/workflow-trigger-derivation.type';

export type WorkflowTriggerDerivationProblem = {
  code: WorkflowValidationIssueCode;
  message: string;
  userFriendlyMessage: MessageDescriptor;
  path?: string;
};

const VARIABLE_PREFIX_PATTERN =
  /^\{\{\s*trigger\.(properties\.)?((after|before)\.)?|\s*\}\}$/g;

const readStepFilters = ({
  settings,
}: Pick<WorkflowAutomatedTrigger, 'settings'>): StepFilter[] => {
  if (
    !isPlainObject(settings) ||
    !('filter' in settings) ||
    !isDefined(settings.filter)
  ) {
    return [];
  }

  return settings.filter.stepFilters;
};

const describeStepFilterFailure = ({
  failure: { reason, message },
  stepFilter,
}: {
  failure: Pick<StepFilterConversionFailure, 'reason' | 'message'>;
  stepFilter: Pick<StepFilter, 'stepOutputKey'> | undefined;
}): WorkflowTriggerDerivationProblem => {
  const stepOutputKey = stepFilter?.stepOutputKey ?? '';
  const fieldPath = stepOutputKey.replace(VARIABLE_PREFIX_PATTERN, '');
  const problem = {
    message: `The trigger filter cannot be stored as a condition: ${message}`,
    path: 'settings.filter',
  };

  switch (reason) {
    case 'UNSUPPORTED_LEFT_VALUE':
      if (!isNonEmptyString(stepOutputKey)) {
        return {
          ...problem,
          code: 'MISSING_SETTING',
          userFriendlyMessage: msg`A condition of the trigger filter has no field. Select a field or remove the condition.`,
        };
      }

      return {
        ...problem,
        code: 'STEP_FILTER_NOT_A_VARIABLE',
        userFriendlyMessage: msg`A condition of the trigger filter compares the text "${stepOutputKey}" instead of a field. Select a field or remove the condition.`,
      };
    case 'UNKNOWN_FIELD':
      return {
        ...problem,
        code: 'FIELD_NOT_FOUND',
        userFriendlyMessage: msg`The trigger filter uses the field "${fieldPath}", which does not exist or is deactivated. Select another field or remove the condition.`,
      };
    case 'UNSUPPORTED_FIELD_PATH':
    case 'UNSUPPORTED_VARIABLE':
      return {
        ...problem,
        code: 'FIELD_REFERENCE_NOT_SUPPORTED',
        userFriendlyMessage: msg`The trigger filter cannot read "${fieldPath}". Select another field or remove the condition.`,
      };
    case 'UNSUPPORTED_VALUE':
      return {
        ...problem,
        code: 'INVALID_SETTING_VALUE',
        userFriendlyMessage: msg`The trigger filter compares "${fieldPath}" with a value it cannot use. Change the value or remove the condition.`,
      };
    case 'UNSUPPORTED_OPERAND':
      return {
        ...problem,
        code: 'STEP_FILTER_OPERAND_NOT_SUPPORTED',
        userFriendlyMessage: msg`The trigger filter compares "${fieldPath}" in a way its type does not support. Change the condition or remove it.`,
      };
    case 'INVALID_FILTER_GROUPS':
      return {
        ...problem,
        code: 'INVALID_SETTING_VALUE',
        userFriendlyMessage: msg`The groups of the trigger filter are not valid. Rebuild the filter.`,
      };
  }
};

export const describeWorkflowTriggerDerivationFailure = ({
  failure: { reason, stepFilterFailures },
  trigger,
}: {
  failure: WorkflowTriggerDerivationFailure;
  trigger: Pick<WorkflowAutomatedTrigger, 'settings'>;
}): WorkflowTriggerDerivationProblem[] => {
  const stepFilters = readStepFilters(trigger);

  if (
    reason === 'UNCONVERTIBLE_FILTER' &&
    isNonEmptyArray(stepFilterFailures)
  ) {
    return stepFilterFailures.map((failure) =>
      describeStepFilterFailure({
        failure,
        stepFilter: stepFilters.find(({ id }) => id === failure.stepFilterId),
      }),
    );
  }

  switch (reason) {
    case 'UNCONVERTIBLE_FILTER':
    case 'FILTER_CONVERSION_ERROR':
    case 'UNREADABLE_CONDITION_TREE':
      return [
        {
          code: 'INVALID_SETTING_VALUE',
          message: `The trigger filter cannot be stored as a condition (${reason}).`,
          userFriendlyMessage: msg`The trigger filter cannot be read. Rebuild the filter.`,
          path: 'settings.filter',
        },
      ];
    case 'FILTER_WITHOUT_ONE_OBJECT_AND_ACTION':
      return [
        {
          code: 'INVALID_SETTING_VALUE',
          message:
            'A trigger with a filter must listen to one existing object and one action.',
          userFriendlyMessage: msg`A trigger with a filter must listen to one object and one action.`,
          path: 'settings.eventName',
        },
      ];
    case 'INVALID_CRON_SCHEDULE':
      return [
        {
          code: 'INVALID_SETTING_VALUE',
          message: 'The schedule of the trigger is not valid.',
          userFriendlyMessage: msg`The schedule of the trigger is not valid.`,
          path: 'settings',
        },
      ];
    case 'INVALID_CONNECTED_ACCOUNT':
      return [
        {
          code: 'INVALID_SETTING_VALUE',
          message: 'The connected account of the trigger is not a valid id.',
          userFriendlyMessage: msg`The account of the trigger is not valid. Choose the account again.`,
          path: 'settings.connectedAccountId',
        },
      ];
    case 'UNRESOLVED_SETTINGS':
      return [
        {
          code: 'INVALID_SETTING_VALUE',
          message:
            'The trigger refers to an object, a field, an event or a schedule that does not exist.',
          userFriendlyMessage: msg`The trigger refers to an object, a field or an event that does not exist. Set up the trigger again.`,
          path: 'settings',
        },
      ];
    case 'APPLICATION_MISMATCH':
      return [
        {
          code: 'INVALID_SETTING_VALUE',
          message:
            'The workflow version belongs to another application than its workflow.',
          userFriendlyMessage: msg`This workflow version belongs to another application than its workflow.`,
        },
      ];
  }
};
