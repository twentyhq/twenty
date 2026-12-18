import { FieldMetadataType } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { getFormStepIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-form-step-issues.util';
import { type WorkflowFormAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const getIssues = (fields: { name: string; label: string }[]) =>
  getFormStepIssues({
    step: {
      id: 'step-1',
      name: 'Ask details',
      type: WorkflowActionType.FORM,
      valid: true,
      settings: {
        input: fields.map((field) => ({
          ...field,
          id: field.name,
          type: FieldMetadataType.TEXT,
        })),
        outputSchema: {},
        errorHandlingOptions: {
          retryOnFailure: { value: 0 },
          continueOnFailure: { value: false },
        },
      },
    } as WorkflowFormAction,
  }).map(({ code, message, path }) => ({ code, message, path }));

describe('getFormStepIssues', () => {
  it('accepts a form whose fields all have a label and their own name', () => {
    expect(
      getIssues([
        { name: 'company', label: 'Company' },
        { name: 'owner', label: 'Owner' },
      ]),
    ).toEqual([]);
  });

  it('asks for at least one field', () => {
    expect(getIssues([])).toEqual([
      {
        code: 'MISSING_SETTING',
        message: 'Form step "Ask details" must have at least one field.',
        path: 'settings.input',
      },
    ]);
  });

  it('reports each repeated name and each missing label at its field', () => {
    expect(
      getIssues([
        { name: 'text', label: 'First' },
        { name: 'text', label: 'Second' },
        { name: 'text', label: 'Third' },
        { name: 'owner', label: '' },
      ]),
    ).toEqual([
      {
        code: 'INVALID_SETTING_VALUE',
        message:
          'Form step "Ask details" has several fields named "text": each name must be unique.',
        path: 'settings.input.1.name',
      },
      {
        code: 'INVALID_SETTING_VALUE',
        message:
          'Form step "Ask details" has several fields named "text": each name must be unique.',
        path: 'settings.input.2.name',
      },
      {
        code: 'MISSING_SETTING',
        message: 'Form step "Ask details" has no label for its field "owner".',
        path: 'settings.input.3.label',
      },
    ]);
  });
});
