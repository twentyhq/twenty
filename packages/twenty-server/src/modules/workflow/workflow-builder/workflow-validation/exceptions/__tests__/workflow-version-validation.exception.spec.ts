import { type I18n, type MessageDescriptor, setupI18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import {
  WorkflowActionType,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { translateUserFriendlyMessageDescriptors } from 'src/engine/core-modules/i18n/utils/translate-user-friendly-message-descriptors.util';
import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { getCronTriggerScheduleIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-cron-trigger-schedule-issues.util';
import { getFormStepIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-form-step-issues.util';
import { type WorkflowFormAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowCronTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const FRENCH_TRANSLATIONS: [MessageDescriptor, string][] = [
  [
    msg({
      message: 'This workflow version is not ready to be activated. {reasons}',
    }),
    "Cette version de workflow n'est pas prête à être activée. {reasons}",
  ],
  [
    msg`No pattern provided in CUSTOM cron trigger`,
    'Aucun modèle fourni dans le déclencheur cron PERSONNALISÉ',
  ],
  [
    msg({ message: 'Form step "{stepLabel}" must have at least one field' }),
    'L\'étape de formulaire "{stepLabel}" doit avoir au moins un champ',
  ],
  [msg({ message: '(+{remaining} more)' }), '(+{remaining} de plus)'],
];

const englishI18n = setupI18n({ locale: 'en', messages: { en: {} } });

const frenchI18n = setupI18n({
  locale: 'fr-FR',
  messages: {
    'fr-FR': Object.fromEntries(
      FRENCH_TRANSLATIONS.map(([{ id }, french]) => [id, french]),
    ),
  },
});

const issue = (message: string): WorkflowValidationIssue => ({
  severity: 'error',
  code: 'INVALID_STEP_PARAMS',
  message,
});

const cronTriggerWithoutPattern: WorkflowCronTrigger = {
  name: 'Schedule',
  type: WorkflowTriggerType.CRON,
  settings: { type: 'CUSTOM', pattern: '', outputSchema: {} },
};

const emptyFormStep: WorkflowFormAction = {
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
};

const getUserMessage = ({
  exception: { userFriendlyMessage },
  i18n = englishI18n,
}: {
  exception: Pick<WorkflowVersionValidationException, 'userFriendlyMessage'>;
  i18n?: I18n;
}) =>
  translateUserFriendlyMessageDescriptors({ userFriendlyMessage }, i18n)
    .userFriendlyMessage;

describe('WorkflowVersionValidationException', () => {
  it('should tell the user why the version cannot be saved', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
      [
        issue(
          'Step "Classify" configuration is invalid - settings.input.questions.0.name: Answer name is required',
        ),
      ],
    );

    expect(getUserMessage({ exception })).toContain('cannot be saved');
    expect(getUserMessage({ exception })).toContain('Answer name is required');
  });

  it('should tell the user why the version cannot be activated', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      [issue('Classify step "Classify" has nothing to classify.')],
    );

    expect(getUserMessage({ exception })).toContain(
      'not ready to be activated',
    );
    expect(getUserMessage({ exception })).toContain('has nothing to classify');
  });

  it('should show the first few reasons and count the rest', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
      ['first', 'second', 'third', 'fourth', 'fifth'].map(issue),
    );

    const message = getUserMessage({ exception });

    expect(message).toContain('first; second; third');
    expect(message).toContain('(+2 more)');
    expect(message).not.toContain('fourth');
  });

  it('should give a French user the reasons in French', () => {
    const exception = new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      [
        ...getCronTriggerScheduleIssues({ trigger: cronTriggerWithoutPattern }),
        ...getFormStepIssues({ step: emptyFormStep }),
        issue('No translated text for {{trigger.id}}'),
        issue('fourth'),
      ],
    );

    expect(getUserMessage({ exception, i18n: frenchI18n })).toBe(
      'Cette version de workflow n\'est pas prête à être activée. Aucun modèle fourni dans le déclencheur cron PERSONNALISÉ; L\'étape de formulaire "Ask budget" doit avoir au moins un champ; No translated text for {{trigger.id}} (+1 de plus)',
    );
    expect(exception.message).toContain(
      'No pattern provided in CUSTOM cron trigger; Form step "Ask budget" must have at least one field.',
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
