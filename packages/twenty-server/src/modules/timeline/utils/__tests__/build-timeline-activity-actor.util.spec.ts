import { FieldActorSource } from 'twenty-shared/types';

import { buildTimelineActivityActor } from 'src/modules/timeline/utils/build-timeline-activity-actor.util';

const APPLICATION = {
  id: '20202020-0687-4c41-b707-ed1bfca972a7',
  name: 'Workspace custom application',
};
const WORKFLOW = {
  id: '20202020-9c4b-4d3e-8f1a-3b2c1d0e9f8a',
  name: 'Enrich new companies',
};
const AGENT = {
  id: '20202020-3b6a-4f0e-9d5c-1a2b3c4d5e6f',
  label: 'Lead scorer',
};
const API_KEY = {
  id: '20202020-f401-4d8a-a731-64d007c27bad',
  name: 'Zapier',
};

describe('buildTimelineActivityActor', () => {
  it('names a workflow actor after its workflow', () => {
    expect(
      buildTimelineActivityActor({
        eventActor: {
          source: FieldActorSource.WORKFLOW,
          context: { workflowId: WORKFLOW.id, applicationId: APPLICATION.id },
        },
        workflow: WORKFLOW,
      }),
    ).toEqual({
      source: FieldActorSource.WORKFLOW,
      name: 'Enrich new companies',
      workspaceMemberId: null,
      context: { workflowId: WORKFLOW.id, applicationId: APPLICATION.id },
    });
  });

  it('names an agent actor after its agent', () => {
    expect(
      buildTimelineActivityActor({
        eventActor: {
          source: FieldActorSource.AGENT,
          context: { agentId: AGENT.id, applicationId: APPLICATION.id },
        },
        agent: AGENT,
      }),
    ).toMatchObject({ source: FieldActorSource.AGENT, name: 'Lead scorer' });
  });

  it('names an API actor after its key', () => {
    expect(
      buildTimelineActivityActor({
        eventActor: {
          source: FieldActorSource.API,
          context: { apiKeyId: API_KEY.id },
        },
        apiKey: API_KEY,
      }),
    ).toEqual({
      source: FieldActorSource.API,
      name: 'Zapier',
      workspaceMemberId: null,
      context: { apiKeyId: API_KEY.id },
    });
  });

  it('names an application actor after its application', () => {
    expect(
      buildTimelineActivityActor({
        eventActor: {
          source: FieldActorSource.APPLICATION,
          context: { applicationId: APPLICATION.id },
        },
        application: APPLICATION,
      }),
    ).toMatchObject({
      source: FieldActorSource.APPLICATION,
      name: APPLICATION.name,
    });
  });

  it('leaves the actor out when what it points to no longer exists', () => {
    expect(
      buildTimelineActivityActor({
        eventActor: {
          source: FieldActorSource.WORKFLOW,
          context: { workflowId: WORKFLOW.id },
        },
      }),
    ).toBeUndefined();
  });

  it('leaves the actor out for a member, who is named through the workspace member', () => {
    expect(
      buildTimelineActivityActor({
        eventActor: { source: FieldActorSource.MANUAL, context: {} },
      }),
    ).toBeUndefined();
  });
});
