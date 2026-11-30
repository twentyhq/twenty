import { Test } from '@nestjs/testing';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { InboxThreadLastMessageTextService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-last-message-text.service';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';

const buildService = async (getCachedEntity: jest.Mock) => {
  const module = await Test.createTestingModule({
    providers: [
      InboxThreadLastMessageTextService,
      {
        provide: CoreEntityCacheService,
        useValue: { get: getCachedEntity },
      },
    ],
  }).compile();

  return module.get(InboxThreadLastMessageTextService);
};

describe('InboxThreadLastMessageTextService', () => {
  it('turns markdown and mentions into plain text with the workspace assistant name', async () => {
    const service = await buildService(
      jest.fn().mockResolvedValue({
        aiChatAssistantProfile: { displayName: 'Scout' },
      }),
    );

    await expect(
      service.toPlainText({
        workspaceId: WORKSPACE_ID,
        markdown:
          '## Recap\n\n[[record:agentChatAssistant:agentChatAssistant:Ada]] will call **[[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Google]]**',
      }),
    ).resolves.toBe('Recap @Scout will call Google');
  });

  it('keeps an empty message empty without reading the workspace', async () => {
    const getCachedEntity = jest.fn();
    const service = await buildService(getCachedEntity);

    await expect(
      service.toPlainText({ workspaceId: WORKSPACE_ID, markdown: null }),
    ).resolves.toBeNull();
    expect(getCachedEntity).not.toHaveBeenCalled();
  });
});
