import { msg } from '@lingui/core/macro';

import { buildWorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/build-workflow-validation-report.util';

describe('buildWorkflowValidationReport', () => {
  it('gives the AI the English message without the text meant for users', () => {
    expect(
      buildWorkflowValidationReport([
        {
          severity: 'error',
          code: 'MISSING_SETTING',
          message: 'The app event trigger has no connected account.',
          userFriendlyMessage: msg`Choose the account whose events start the workflow`,
          stepId: 'trigger',
        },
      ]),
    ).toEqual({
      issues: [
        {
          code: 'MISSING_SETTING',
          message: 'The app event trigger has no connected account.',
          stepId: 'trigger',
        },
      ],
      warnings: [],
    });
  });
});
