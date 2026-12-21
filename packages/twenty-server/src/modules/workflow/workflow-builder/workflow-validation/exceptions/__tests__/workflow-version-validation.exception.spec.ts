import { i18n, setupI18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import {
  WorkflowActionType,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { getFormStepIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-form-step-issues.util';

const issue = (message: string): WorkflowValidationIssue => ({
  severity: 'error',
  code: 'INVALID_STEP_PARAMS',
  message,
});

const emptyFormStepIssues = getFormStepIssues({
  step: {
    id: 'step-1',
    name: 'Ask budget',
    type: WorkflowActionType.FORM,
    valid: true,
    settings: {
      input: [],
      outputSchema: {},
      errorHandlingOptions: {
        retryOnFailure: { value: 0 },
        continueOnFailure: { value: false },
      },
    },
  },
  objectIdByNameSingular: {},
});

const userMessageOf = (exception: WorkflowVersionValidationException): string =>
  i18n._(exception.userFriendlyMessage);

describe('WorkflowVersionValidationException', () => {
  beforeAll(() => {
    i18n.loadAndActivate({ locale: 'en', messages: {} });
  });

  it('should tell the user why the version cannot be saved', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
      [
        issue(
          'Step "Classify" configuration is invalid - settings.input.questions.0.name: Answer name is required',
        ),
      ],
    );

    expect(userMessageOf(exception)).toContain('cannot be saved');
    expect(userMessageOf(exception)).toContain('Answer name is required');
  });

  it('should tell the user why the version cannot be activated', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      [issue('Classify step "Classify" has nothing to classify.')],
    );

    expect(userMessageOf(exception)).toContain('not ready to be activated');
    expect(userMessageOf(exception)).toContain('has nothing to classify');
  });

  it('should show the first few reasons and count the rest', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
      ['first', 'second', 'third', 'fourth', 'fifth'].map(issue),
    );

    const message = userMessageOf(exception);

    expect(message).toContain('first; second; third');
    expect(message).toContain('(+2 more)');
    expect(message).not.toContain('fourth');
  });

  it('should show a French user the first reason in French', () => {
    const { id } = msg({
      message: 'Form step "{stepLabel}" must have at least one field',
    });
    const frenchI18n = setupI18n({
      locale: 'fr-FR',
      messages: {
        'fr-FR': {
          [id]: 'L\'étape de formulaire "{stepLabel}" doit avoir au moins un champ',
        },
      },
    });

    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      [...emptyFormStepIssues, issue('second')],
    );

    expect(frenchI18n._(exception.userFriendlyMessage)).toBe(
      'L\'étape de formulaire "Ask budget" doit avoir au moins un champ',
    );
    expect(exception.message).toContain(
      'Form step "Ask budget" must have at least one field.; second',
    );
  });

  it('should list the reasons when the first one has no user text', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      [issue('first'), ...emptyFormStepIssues],
    );

    expect(userMessageOf(exception)).toBe(
      'This workflow version is not ready to be activated. first; Form step "Ask budget" must have at least one field.',
    );
  });

  it('should keep every reason on the exception for the logs', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
      ['first', 'second', 'third', 'fourth'].map(issue),
    );

    expect(exception.message).toContain('fourth');
    expect(exception.issues).toHaveLength(4);
  });
});
