import { FieldActorSource } from 'twenty-shared/types';

import { buildActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/build-actor-metadata-from-auth-context.util';
import { findActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/find-actor-metadata-from-auth-context.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

const WORKSPACE = {
  id: '20202020-1c25-4d02-bf25-6aeccf7ea419',
} as FlatWorkspace;

const APPLICATION = {
  id: '20202020-0687-4c41-b707-ed1bfca972a7',
  name: 'Workspace custom application',
} as FlatApplication;

const WORKFLOW_ID = '20202020-9c4b-4d3e-8f1a-3b2c1d0e9f8a';

describe('buildActorMetadataFromAuthContext', () => {
  it('attributes writes to the acting workflow by its name', () => {
    const actor = buildActorMetadataFromAuthContext(
      buildApplicationAuthContext({
        workspace: WORKSPACE,
        application: APPLICATION,
        actingWorkflow: { id: WORKFLOW_ID, name: '  Enrich new companies ' },
      }),
    );

    expect(actor).toEqual({
      source: FieldActorSource.WORKFLOW,
      name: 'Enrich new companies',
      workspaceMemberId: null,
      context: { workflowId: WORKFLOW_ID, applicationId: APPLICATION.id },
    });
  });

  it('names an unnamed acting workflow generically', () => {
    const actor = buildActorMetadataFromAuthContext(
      buildApplicationAuthContext({
        workspace: WORKSPACE,
        application: APPLICATION,
        actingWorkflow: { id: WORKFLOW_ID, name: null },
      }),
    );

    expect(actor.name).toBe('Workflow');
  });

  it('attributes writes to the application without an acting workflow', () => {
    const actor = buildActorMetadataFromAuthContext(
      buildApplicationAuthContext({
        workspace: WORKSPACE,
        application: APPLICATION,
      }),
    );

    expect(actor.source).toBe(FieldActorSource.APPLICATION);
    expect(actor.name).toBe(APPLICATION.name);
  });
});

describe('findActorMetadataFromAuthContext', () => {
  it('returns undefined for contexts that name no actor', () => {
    expect(findActorMetadataFromAuthContext(undefined)).toBeUndefined();
    expect(
      findActorMetadataFromAuthContext(buildSystemAuthContext(WORKSPACE.id)),
    ).toBeUndefined();
  });
});
