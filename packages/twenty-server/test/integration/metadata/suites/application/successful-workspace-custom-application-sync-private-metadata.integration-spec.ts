import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { deleteCoreWorkflows } from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createMemberCoreWorkflow } from 'test/integration/graphql/suites/workflow/utils/create-member-core-workflow.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { createOneViewField } from 'test/integration/metadata/suites/view-field/utils/create-one-view-field.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS, type SyncAction } from 'twenty-shared/metadata';
import { NavigationMenuItemType, ViewType } from 'twenty-shared/types';
import { v4 } from 'uuid';

type CreatedEntity = { id: string; universalIdentifier: string };

describe('workspace Custom application sync with private metadata', () => {
  let manifest: Manifest;
  let coverageUniversalIdentifiers: string[];
  let sharedView: CreatedEntity;
  let sharedViewFieldUniversalIdentifier: string;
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
    const personObjectId = await findObjectMetadataIdByName('person');

    sharedView = await createView({
      name: 'Shared people pruned by sync',
      objectMetadataId: personObjectId,
      isPrivate: false,
    });
    privateView = await createView({
      name: 'Private people kept by sync',
      objectMetadataId: personObjectId,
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

    const { data } = await exportApplication({
      universalIdentifier:
        await findWorkspaceCustomApplicationUniversalIdentifier(
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        ),
    });

    manifest = data.exportApplication.manifest;
    coverageUniversalIdentifiers = data.exportApplication.coverage.map(
      ({ universalIdentifier }) => universalIdentifier,
    );

    const { data: viewFieldData } = await createOneViewField({
      expectToFail: false,
      input: {
        viewId: sharedView.id,
        fieldMetadataId: await findFieldMetadataIdByName({
          objectMetadataId: personObjectId,
          fieldName: 'jobTitle',
        }),
        position: 0,
      },
      gqlFields: 'universalIdentifier',
    });

    sharedViewFieldUniversalIdentifier =
      viewFieldData.createViewField.universalIdentifier;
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

  it('omits private views, agents and workflows from the export and coverage', () => {
    const exportedManifest = JSON.stringify(manifest);

    expect(coverageUniversalIdentifiers).toContain(
      sharedView.universalIdentifier,
    );
    for (const { universalIdentifier } of [
      privateView,
      privateAgent,
      privateWorkflow,
    ]) {
      expect(exportedManifest).not.toContain(universalIdentifier);
      expect(coverageUniversalIdentifiers).not.toContain(universalIdentifier);
    }
  });

  it('deletes a shared view missing from the manifest and leaves private views, agents and workflows alone', async () => {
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

  it.each(['private', 'missing'])(
    'rejects a navigation item on a %s view',
    async (target) => {
      const { errors } = await syncApplication({
        manifest: {
          ...manifest,
          navigationMenuItems: [
            ...manifest.navigationMenuItems,
            {
              universalIdentifier: v4(),
              type: NavigationMenuItemType.VIEW,
              position: 0,
              viewUniversalIdentifier:
                target === 'private' ? privateView.universalIdentifier : v4(),
            },
          ],
        },
        dryRun: true,
        expectToFail: true,
      });

      expect(
        errors?.[0]?.extensions?.errors?.navigationMenuItem?.[0]?.errors?.[0],
      ).toMatchObject({
        code: 'INVALID_NAVIGATION_MENU_ITEM_INPUT',
        message: 'Target view not found',
      });
    },
    60000,
  );

  it.each([
    ['create', 'private'],
    ['create', 'missing'],
    ['update', 'private'],
    ['update', 'missing'],
  ])(
    'rejects a standalone view field %s targeting a %s view',
    async (operation, target) => {
      const { errors } = await syncApplication({
        manifest: {
          ...manifest,
          viewFields: [
            ...(manifest.viewFields ?? []),
            {
              universalIdentifier:
                operation === 'create'
                  ? v4()
                  : sharedViewFieldUniversalIdentifier,
              viewUniversalIdentifier:
                target === 'private' ? privateView.universalIdentifier : v4(),
              fieldMetadataUniversalIdentifier:
                STANDARD_OBJECTS.person.fields.jobTitle.universalIdentifier,
              position: 0,
            },
          ],
        },
        dryRun: true,
        expectToFail: true,
      });

      expect(errors?.[0]?.extensions?.errors?.viewField?.[0]).toMatchObject({
        type: operation,
        errors: [
          {
            code: 'INVALID_VIEW_DATA',
            message:
              operation === 'create'
                ? 'View not found'
                : 'View field to update parent view not found',
          },
        ],
      });
    },
    60000,
  );

  it('refuses a manifest view that reuses the identifier of a private view', async () => {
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

  it('refuses a manifest agent that reuses the identifier of a private agent', async () => {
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
      },
      dryRun: true,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.errors?.agent?.[0]?.errors).toContainEqual(
      expect.objectContaining({ code: 'ENTITY_ALREADY_EXISTS' }),
    );
  }, 60000);
});
