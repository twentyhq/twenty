import { Test } from '@nestjs/testing';

import { isDefined } from 'twenty-shared/utils';

import {
  coreWorkflowGraphqlRequest,
  createCoreWorkflow,
  deleteCoreWorkflows,
  linkCoreWorkflowToLegacyWorkspaceIds,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { pollWorkflowGraphqlRequest } from 'test/integration/graphql/suites/workflow/utils/poll-workflow-graphql-request.util';
import { workflowGraphqlRequest } from 'test/integration/graphql/suites/workflow/utils/workflow-graphql-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import {
  CoreWorkflowOrderByDirection,
  CoreWorkflowOrderByField,
} from 'src/engine/core-modules/workflow/dtos/core-workflows.input';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { WorkspaceCoreWorkflowVersionsByCoreWorkflowIdCacheService } from 'src/engine/metadata-modules/flat-workflow-version/services/workspace-core-workflow-versions-by-core-workflow-id-cache.service';
import { WorkspaceFlatWorkflowVersionMapCacheService } from 'src/engine/metadata-modules/flat-workflow-version/services/workspace-flat-workflow-version-map-cache.service';
import { WorkspaceFlatWorkflowMapCacheService } from 'src/engine/metadata-modules/flat-workflow/services/workspace-flat-workflow-map-cache.service';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const CORE_WORKFLOW_QUERY = `
  query CoreWorkflow($workspaceWorkflowId: UUID!) {
    coreWorkflow(workspaceWorkflowId: $workspaceWorkflowId) {
      id
      name
      statuses
      workspaceWorkflowId
      updatedAt
    }
  }
`;

const CORE_WORKFLOW_BY_ID_QUERY = `
  query CoreWorkflowById($coreWorkflowId: UUID!) {
    coreWorkflowById(coreWorkflowId: $coreWorkflowId) {
      id
      name
      statuses
      workspaceWorkflowId
      updatedAt
    }
  }
`;

const CORE_WORKFLOW_VERSIONS_QUERY = `
  query CoreWorkflowVersions($workspaceWorkflowId: UUID!) {
    coreWorkflowVersions(workspaceWorkflowId: $workspaceWorkflowId) {
      id
      label
      status
      createdAt
      updatedAt
    }
  }
`;

const CORE_WORKFLOW_VERSION_BY_ID_QUERY = `
  query CoreWorkflowVersionById($coreWorkflowVersionId: UUID!) {
    coreWorkflowVersionById(coreWorkflowVersionId: $coreWorkflowVersionId) {
      id
      label
      status
      trigger
      steps
      createdAt
      updatedAt
    }
  }
`;

type CoreWorkflowResult = {
  id: string;
  name: string | null;
  statuses: string[];
  workspaceWorkflowId: string | null;
  updatedAt: string;
};

type CoreWorkflowVersionResult = {
  id: string;
  label: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

describe('coreWorkflow (e2e)', () => {
  let coreWorkflowId: string;
  let workspaceWorkflowId: string | null;

  beforeAll(async () => {
    const createdCoreWorkflow = await createCoreWorkflow({
      name: 'Core Workflow Read',
    });

    coreWorkflowId = createdCoreWorkflow.coreWorkflowId;
    ({ workspaceWorkflowId } = await linkCoreWorkflowToLegacyWorkspaceIds({
      coreWorkflowId,
    }));
  });

  afterAll(async () => {
    if (!isDefined(coreWorkflowId)) {
      return;
    }

    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
  });

  it('should read one workflow by its workspace id', async () => {
    const coreWorkflow = await pollWorkflowGraphqlRequest<
      { coreWorkflow: CoreWorkflowResult | null },
      CoreWorkflowResult | null | undefined
    >({
      query: CORE_WORKFLOW_QUERY,
      variables: { workspaceWorkflowId },
      extract: (data) => data?.coreWorkflow,
      until: isDefined,
    });

    expect(coreWorkflow).toEqual({
      id: expect.any(String),
      name: 'Core Workflow Read',
      statuses: ['DRAFT'],
      workspaceWorkflowId,
      updatedAt: expect.any(String),
    });
  });

  it('should return null for a workflow that does not exist', async () => {
    const response = await workflowGraphqlRequest(CORE_WORKFLOW_QUERY, {
      workspaceWorkflowId: '00000000-0000-4000-8000-000000000000',
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.coreWorkflow).toBeNull();
  });

  it('should read one workflow by its core id', async () => {
    const coreWorkflow = await pollWorkflowGraphqlRequest<
      { coreWorkflow: CoreWorkflowResult | null },
      CoreWorkflowResult | null | undefined
    >({
      query: CORE_WORKFLOW_QUERY,
      variables: { workspaceWorkflowId },
      extract: (data) => data?.coreWorkflow,
      until: isDefined,
    });

    const response = await workflowGraphqlRequest(CORE_WORKFLOW_BY_ID_QUERY, {
      coreWorkflowId: coreWorkflow?.id,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.coreWorkflowById).toEqual({
      id: coreWorkflow?.id,
      name: 'Core Workflow Read',
      statuses: ['DRAFT'],
      workspaceWorkflowId,
      updatedAt: expect.any(String),
    });
  });

  it('should open a workflow immediately after another server creates it', async () => {
    const reader = await Test.createTestingModule({
      imports: [WorkspaceCacheModule],
      providers: [
        CoreWorkflowListService,
        CoreWorkflowAccessService,
        ItemAccessService,
        WorkspaceFlatWorkflowMapCacheService,
        WorkspaceFlatWorkflowVersionMapCacheService,
        WorkspaceCoreWorkflowVersionsByCoreWorkflowIdCacheService,
      ],
    })
      .useMocker((token) => {
        if (typeof token === 'function') {
          return getAppProviderByClassName(token.name);
        }
        if (typeof token === 'string') {
          return global.app.get(token);
        }
      })
      .compile();
    const workflows = reader.get(CoreWorkflowListService);
    const caller = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      callerApplication: undefined,
    };
    const readerAuthContext = buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID);
    const readerClock = jest.spyOn(Date, 'now').mockReturnValue(Date.now());
    let createdId: string | undefined;

    try {
      await reader.init();
      await withWorkspaceAuthContext(readerAuthContext, () =>
        workflows.findManyByWorkspaceId({
          ...caller,
          first: 60,
          orderBy: CoreWorkflowOrderByField.UPDATED_AT,
          orderByDirection: CoreWorkflowOrderByDirection.DESC,
        }),
      );

      const { createCoreWorkflow: workflow } =
        await coreWorkflowGraphqlRequest<{
          createCoreWorkflow: { id: string };
        }>({
          query: 'mutation { createCoreWorkflow(input: {}) { id } }',
        });
      createdId = workflow.id;

      await expect(
        withWorkspaceAuthContext(readerAuthContext, () =>
          workflows.findOneById({ ...caller, coreWorkflowId: workflow.id }),
        ),
      ).resolves.toMatchObject({
        id: createdId,
        statuses: ['DRAFT'],
      });
    } finally {
      readerClock.mockRestore();
      await reader.close();
      if (isDefined(createdId)) {
        await deleteCoreWorkflows({ coreWorkflowIds: [createdId] });
      }
    }
  });

  it('should return null for a core id that does not exist', async () => {
    const response = await workflowGraphqlRequest(CORE_WORKFLOW_BY_ID_QUERY, {
      coreWorkflowId: '00000000-0000-4000-8000-000000000000',
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.coreWorkflowById).toBeNull();
  });

  it('should expose the version content the show page renders', async () => {
    const versions = await pollWorkflowGraphqlRequest<
      { coreWorkflowVersions: CoreWorkflowVersionResult[] },
      CoreWorkflowVersionResult[]
    >({
      query: CORE_WORKFLOW_VERSIONS_QUERY,
      variables: { workspaceWorkflowId },
      extract: (data) => data?.coreWorkflowVersions ?? [],
      until: (polledVersions) => polledVersions.length === 1,
    });

    expect(versions).toEqual([
      {
        id: expect.any(String),
        label: 'v1',
        status: 'DRAFT',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    ]);

    const versionResponse = await workflowGraphqlRequest(
      CORE_WORKFLOW_VERSION_BY_ID_QUERY,
      { coreWorkflowVersionId: versions[0].id },
    );

    expect(versionResponse.body.errors).toBeUndefined();
    expect(versionResponse.body.data.coreWorkflowVersionById).toEqual(
      expect.objectContaining({
        id: versions[0].id,
        status: 'DRAFT',
        updatedAt: expect.any(String),
      }),
    );
  });
});
