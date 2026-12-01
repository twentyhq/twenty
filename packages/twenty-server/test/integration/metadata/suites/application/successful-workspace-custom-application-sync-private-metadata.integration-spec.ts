import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { deleteCoreWorkflows } from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createMemberCoreWorkflow } from 'test/integration/graphql/suites/workflow/utils/create-member-core-workflow.util';
import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS, type SyncAction } from 'twenty-shared/metadata';
import {
  NavigationMenuItemType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { WORKSPACE_CUSTOM_APPLICATION_NAME } from 'src/engine/core-modules/application/constants/workspace-custom-application.constant';

type CreatedEntity = { id: string; universalIdentifier: string };

describe('workspace Custom application sync with private metadata', () => {
  let customApplicationUniversalIdentifier: string;
  let sharedView: CreatedEntity;
  let privateView: CreatedEntity;
  let privateAgent: CreatedEntity;
  let privateWorkflow: CreatedEntity;

  const createView = async ({
    name,
    objectMetadataId,
    isPrivate,
  }: {
    name: string;
    objectMetadataId: string;
    isPrivate: boolean;
  }): Promise<CreatedEntity> => {
    const { data } = await createOneView({
      expectToFail: false,
      input: {
        name,
        objectMetadataId,
        type: ViewType.TABLE,
        icon: 'IconUser',
        isPrivate,
      },
      gqlFields: 'id universalIdentifier',
    });

    return data.createView;
  };

  beforeAll(async () => {
    const { data: applicationsData } = await findManyApplications({
      expectToFail: false,
    });
    const customApplication = applicationsData.findManyApplications.find(
      ({ name }) => name === WORKSPACE_CUSTOM_APPLICATION_NAME,
    );

    jestExpectToBeDefined(customApplication);
    customApplicationUniversalIdentifier =
      customApplication.universalIdentifier;

    const personObject = (
      await findManyObjectMetadata({
        expectToFail: false,
        input: { filter: {}, paging: { first: 1000 } },
        gqlFields: 'id nameSingular',
      })
    ).objects.find(({ nameSingular }) => nameSingular === 'person');

    jestExpectToBeDefined(personObject);

    sharedView = await createView({
      name: 'Shared people pruned by sync',
      objectMetadataId: personObject.id,
      isPrivate: false,
    });
    privateView = await createView({
      name: 'Private people kept by sync',
      objectMetadataId: personObject.id,
      isPrivate: true,
    });

    const { data: agentData } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Private agent kept by sync',
        prompt: 'Private agent prompt',
        modelId: TEST_AI_MODEL_ID,
        responseFormat: { type: 'text' },
        isPrivate: true,
      },
      gqlFields: 'id universalIdentifier',
    });

    privateAgent = agentData.createOneAgent;

    const { coreWorkflowId } = await createMemberCoreWorkflow({
      name: 'Private workflow kept by sync',
      isPrivate: true,
    });
    const [{ universalIdentifier: workflowUniversalIdentifier }] =
      await global.testDataSource.query(
        `SELECT "universalIdentifier" FROM core."workflow" WHERE id = $1`,
        [coreWorkflowId],
      );

    privateWorkflow = {
      id: coreWorkflowId,
      universalIdentifier: workflowUniversalIdentifier,
    };
  }, 60000);

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [privateWorkflow.id] });
    await deleteOneAgent({
      expectToFail: false,
      input: { id: privateAgent.id },
    });
    await destroyOneView({ expectToFail: false, viewId: privateView.id });
    await destroyOneView({ expectToFail: false, viewId: sharedView.id });
  });

  const exportCustomApplicationManifest = async (): Promise<Manifest> => {
    const { data } = await exportApplication({
      universalIdentifier: customApplicationUniversalIdentifier,
      expectToFail: false,
    });

    return data.exportApplication.manifest;
  };

  it('deletes a shared view missing from the manifest and leaves private views, agents and workflows alone', async () => {
    const manifest = await exportCustomApplicationManifest();

    expect(
      manifest.views.map(({ universalIdentifier }) => universalIdentifier),
    ).not.toContain(privateView.universalIdentifier);
    expect(
      manifest.agents.map(({ universalIdentifier }) => universalIdentifier),
    ).not.toContain(privateAgent.universalIdentifier);
    expect(
      (manifest.workflows ?? []).map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    ).not.toContain(privateWorkflow.universalIdentifier);

    const { data, errors } = await syncApplication({
      manifest: {
        ...manifest,
        views: manifest.views.filter(
          ({ universalIdentifier }) =>
            universalIdentifier !== sharedView.universalIdentifier,
        ),
      },
      dryRun: true,
      inferDeletionFromMissingEntities: true,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    const { actions } = data.syncApplication;
    const privateUniversalIdentifiers = [
      privateView.universalIdentifier,
      privateAgent.universalIdentifier,
      privateWorkflow.universalIdentifier,
    ];
    const touchesPrivateMetadata = (action: SyncAction) => {
      const actionValues: unknown[] = [
        'universalIdentifier' in action ? action.universalIdentifier : null,
        ...Object.values(action.flatEntity ?? {}),
      ];

      return privateUniversalIdentifiers.some((universalIdentifier) =>
        actionValues.includes(universalIdentifier),
      );
    };

    expect(actions).toContainEqual(
      expect.objectContaining({
        type: 'delete',
        metadataName: 'view',
        universalIdentifier: sharedView.universalIdentifier,
      }),
    );
    expect(actions.filter(touchesPrivateMetadata)).toEqual([]);
  }, 60000);

  it('reports a navigation item on a private view as not found', async () => {
    const manifest = await exportCustomApplicationManifest();

    const { errors } = await syncApplication({
      manifest: {
        ...manifest,
        navigationMenuItems: [
          ...manifest.navigationMenuItems,
          {
            universalIdentifier: v4(),
            type: NavigationMenuItemType.VIEW,
            position: 0,
            viewUniversalIdentifier: privateView.universalIdentifier,
          },
        ],
      },
      dryRun: true,
      expectToFail: true,
    });

    expect(
      errors?.[0]?.extensions?.errors?.navigationMenuItem?.[0]?.errors?.[0],
    ).toMatchObject({
      code: 'ENTITY_NOT_FOUND',
      message: `view "${privateView.universalIdentifier}" not found`,
    });
  }, 60000);

  it('reports a widget configured with a private view as not found', async () => {
    const manifest = await exportCustomApplicationManifest();

    const { errors } = await syncApplication({
      manifest: {
        ...manifest,
        pageLayouts: [
          ...manifest.pageLayouts,
          {
            universalIdentifier: v4(),
            name: 'Dashboard on a private view',
            type: PageLayoutType.DASHBOARD,
            tabs: [
              {
                universalIdentifier: v4(),
                title: 'Records',
                position: 0,
                layoutMode: PageLayoutTabLayoutMode.GRID,
                widgets: [
                  {
                    universalIdentifier: v4(),
                    title: 'Private records',
                    type: WidgetType.RECORD_TABLE,
                    objectUniversalIdentifier:
                      STANDARD_OBJECTS.person.universalIdentifier,
                    position: {
                      layoutMode: PageLayoutTabLayoutMode.GRID,
                      row: 0,
                      column: 0,
                      rowSpan: 4,
                      columnSpan: 6,
                    },
                    configuration: {
                      configurationType: 'RECORD_TABLE',
                      viewUniversalIdentifier: privateView.universalIdentifier,
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
      dryRun: true,
      expectToFail: true,
    });

    expect(
      errors?.[0]?.extensions?.errors?.pageLayoutWidget?.[0]?.errors?.[0],
    ).toMatchObject({
      code: 'ENTITY_NOT_FOUND',
      message: `view "${privateView.universalIdentifier}" not found`,
    });
  }, 60000);

  it('refuses a manifest view that reuses the identifier of a private view', async () => {
    const manifest = await exportCustomApplicationManifest();

    const { errors } = await syncApplication({
      manifest: {
        ...manifest,
        views: [
          ...manifest.views,
          {
            universalIdentifier: privateView.universalIdentifier,
            name: 'View reusing a private identifier',
            objectUniversalIdentifier:
              STANDARD_OBJECTS.person.universalIdentifier,
            type: ViewType.TABLE,
            icon: 'IconUser',
            position: 0,
          },
        ],
      },
      dryRun: true,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.errors?.view?.[0]?.errors).toContainEqual(
      expect.objectContaining({ code: 'ENTITY_ALREADY_EXISTS' }),
    );
  }, 60000);

  it('refuses a workflow step bound to an agent that reuses the identifier of a private agent', async () => {
    const manifest = await exportCustomApplicationManifest();
    const stepUniversalIdentifier = v4();

    const { errors } = await syncApplication({
      manifest: {
        ...manifest,
        agents: [
          ...manifest.agents,
          {
            universalIdentifier: privateAgent.universalIdentifier,
            name: 'agent-reusing-a-private-identifier',
            label: 'Agent reusing a private identifier',
            prompt: 'Borrowed prompt',
            responseFormat: { type: 'text' },
          },
        ],
        workflows: [
          ...(manifest.workflows ?? []),
          {
            universalIdentifier: v4(),
            name: 'Run an agent reusing a private identifier',
            version: {
              trigger: {
                universalIdentifier: v4(),
                type: 'MANUAL',
                nextStepIds: [stepUniversalIdentifier],
              },
              steps: [
                {
                  universalIdentifier: stepUniversalIdentifier,
                  name: 'Ask the agent',
                  type: 'AI_AGENT',
                  nextStepIds: [],
                  input: {
                    agentUniversalIdentifier: privateAgent.universalIdentifier,
                    prompt: 'Summarize the record',
                  },
                },
              ],
            },
          },
        ],
      },
      dryRun: true,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.errors?.agent?.[0]?.errors).toContainEqual(
      expect.objectContaining({ code: 'ENTITY_ALREADY_EXISTS' }),
    );
  }, 60000);
});
