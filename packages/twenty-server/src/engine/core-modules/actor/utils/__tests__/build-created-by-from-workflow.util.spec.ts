import { FieldActorSource } from 'twenty-shared/types';

import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';

const WORKFLOW_ID = '20202020-9c4b-4d3e-8f1a-3b2c1d0e9f8a';
const APPLICATION_ID = '20202020-0687-4c41-b707-ed1bfca972a7';

describe('buildCreatedByFromWorkflow', () => {
  it('attributes writes to the workflow by its trimmed name', () => {
    expect(
      buildCreatedByFromWorkflow({
        workflow: { id: WORKFLOW_ID, name: '  Enrich new companies ' },
        applicationId: APPLICATION_ID,
      }),
    ).toEqual({
      source: FieldActorSource.WORKFLOW,
      name: 'Enrich new companies',
      workspaceMemberId: null,
      context: { workflowId: WORKFLOW_ID, applicationId: APPLICATION_ID },
    });
  });

  it('names an unnamed workflow generically', () => {
    for (const name of [null, '', '   ']) {
      expect(
        buildCreatedByFromWorkflow({ workflow: { id: WORKFLOW_ID, name } })
          .name,
      ).toBe('Workflow');
    }
  });

  it('leaves the application out of the context when none is given', () => {
    expect(
      buildCreatedByFromWorkflow({
        workflow: { id: WORKFLOW_ID, name: 'Enrich new companies' },
      }).context,
    ).toEqual({ workflowId: WORKFLOW_ID });
  });
});
