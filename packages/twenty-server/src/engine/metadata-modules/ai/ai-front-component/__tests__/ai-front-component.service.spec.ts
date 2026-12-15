import { Readable } from 'node:stream';

import { Test } from '@nestjs/testing';
import { PageLayoutType } from 'twenty-shared/types';

import { PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { AiFrontComponentService } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.service';
import { PUBLISH_FRONT_COMPONENT_TOOL } from 'src/engine/metadata-modules/ai/ai-front-component/constants/publish-front-component-tool.constant';
import { type FrontComponentDraftOrigin } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft-origin.type';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

describe('Front component draft access', () => {
  const draftId = 'c04c93ea-73ce-45f2-8ce3-226622592e4e';
  const workspaceId = 'workspace';
  const userWorkspaceId = 'member';
  const context = {
    workspaceId,
    userWorkspaceId,
    threadId: 'other-chat',
    authContext: buildSystemAuthContext(workspaceId),
    approvedToolName: PUBLISH_FRONT_COMPONENT_TOOL.name,
  };
  const readFile = jest.fn();
  let service: AiFrontComponentService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AiFrontComponentService,
        {
          provide: PostgresAdvisoryLockService,
          useValue: {
            tryWithLock: async (
              _key: string,
              callback: () => Promise<unknown>,
            ) => ({
              acquired: true,
              value: await callback(),
            }),
          },
        },
        { provide: FileStorageService, useValue: { readFile } },
        {
          provide: ApplicationService,
          useValue: {
            findWorkspaceTwentyStandardAndCustomApplicationOrThrow:
              async () => ({
                workspaceCustomFlatApplication: { universalIdentifier: 'app' },
              }),
          },
        },
        {
          provide: SettingPermissionsService,
          useValue: { userWorkspaceHasPermissionFlag: async () => true },
        },
        {
          provide: CommonApiContextBuilderService,
          useValue: {
            build: async () => ({ selectedFields: { fields: { name: {} } } }),
          },
        },
      ],
    })
      .useMocker(() => ({}))
      .compile();

    service = module.get(AiFrontComponentService);
  });

  const mockDraft = (origin: FrontComponentDraftOrigin) => {
    const draft = {
      id: draftId,
      ...origin,
      userWorkspaceId,
      checksum: 'checksum',
      expiresAt: Date.now() + 60000,
    };

    readFile.mockResolvedValueOnce(
      Readable.from([Buffer.from(JSON.stringify(draft))]),
    );
  };

  it('lets the author read a draft from another chat', async () => {
    mockDraft({ threadId: 'original-chat' });

    await expect(
      service.getDraftOrThrow({
        workspaceId,
        userWorkspaceId,
        draftId,
        origin: { threadId: context.threadId },
      }),
    ).resolves.toMatchObject({ id: draftId });
  });

  it('tells the author to start a new draft when revising from another chat', async () => {
    mockDraft({ threadId: 'original-chat' });

    await expect(
      service.createDraft({
        context,
        draftInput: {
          previousDraftId: draftId,
          name: 'Companies',
          pageLayoutType: PageLayoutType.DASHBOARD,
          source: 'export const Component = () => null;',
          query: { objectName: 'company', select: ['name'], limit: 1 },
          sampleRecords: [{ name: 'Acme' }],
        },
      }),
    ).rejects.toThrow('belongs to another chat. Start a new draft.');
  });

  it('requires approval in the original chat even when the checksum matches', async () => {
    mockDraft({ threadId: 'original-chat' });

    await expect(
      service.publish({
        context,
        draftId,
        checksum: 'checksum',
      }),
    ).rejects.toThrow('Approve this draft in its original chat.');
  });

  it('hides a draft from another MCP application of the same member', async () => {
    mockDraft({ mcpApplicationId: 'first-client' });

    await expect(
      service.getDraftOrThrow({
        workspaceId,
        userWorkspaceId,
        draftId,
        origin: { mcpApplicationId: 'second-client' },
      }),
    ).rejects.toThrow('Component draft not found or expired.');
  });
});
