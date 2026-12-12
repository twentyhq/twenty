import { FieldActorSource } from 'twenty-shared/types';

import { buildApplicationActorMetadata } from 'src/engine/core-modules/actor/utils/build-application-actor-metadata.util';

const APPLICATION = {
  id: '20202020-0687-4c41-b707-ed1bfca972a7',
  name: 'Workspace custom application',
};

const ACTING_AGENT = {
  id: '20202020-3b6a-4f0e-9d5c-1a2b3c4d5e6f',
  label: 'Lead scorer',
};

const ACTING_WORKFLOW = {
  id: '20202020-9c4b-4d3e-8f1a-3b2c1d0e9f8a',
  name: 'Enrich new companies',
};

describe('buildApplicationActorMetadata', () => {
  it('attributes writes to the acting workflow', () => {
    expect(
      buildApplicationActorMetadata({
        application: APPLICATION,
        actingWorkflow: ACTING_WORKFLOW,
      }),
    ).toEqual({
      source: FieldActorSource.WORKFLOW,
      name: 'Enrich new companies',
      workspaceMemberId: null,
      context: {
        workflowId: ACTING_WORKFLOW.id,
        applicationId: APPLICATION.id,
      },
    });
  });

  it('attributes writes to the acting agent over the acting workflow', () => {
    const actor = buildApplicationActorMetadata({
      application: APPLICATION,
      actingAgent: ACTING_AGENT,
      actingWorkflow: ACTING_WORKFLOW,
    });

    expect(actor.source).toBe(FieldActorSource.AGENT);
    expect(actor.context).toEqual({
      agentId: ACTING_AGENT.id,
      applicationId: APPLICATION.id,
    });
  });

  it('attributes writes to the application when nothing acts for it', () => {
    expect(
      buildApplicationActorMetadata({ application: APPLICATION }),
    ).toMatchObject({
      source: FieldActorSource.APPLICATION,
      name: APPLICATION.name,
    });
  });
});
