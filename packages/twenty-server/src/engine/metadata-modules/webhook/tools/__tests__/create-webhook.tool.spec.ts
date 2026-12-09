import { Test } from '@nestjs/testing';

import { CreateWebhookTool } from 'src/engine/metadata-modules/webhook/tools/create-webhook.tool';
import { WebhookService } from 'src/engine/metadata-modules/webhook/webhook.service';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const ROLE_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';

describe('CreateWebhookTool', () => {
  it('should return the generated signing secret so the receiver can verify payloads', async () => {
    const webhookService = {
      create: jest.fn().mockImplementation(async ({ input }) => ({
        id: '20202020-cccc-4d02-bf25-6aeccf7ea419',
        targetUrl: input.targetUrl,
        operations: input.operations,
        description: input.description,
        secret: 'generated-secret',
      })),
    };

    const module = await Test.createTestingModule({
      providers: [
        CreateWebhookTool,
        { provide: WebhookService, useValue: webhookService },
      ],
    }).compile();

    const tool = module.get(CreateWebhookTool);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({
        targetUrl: 'https://example.com/hook',
        operations: [{ kind: 'record', object: 'person', event: 'created' }],
        roleId: ROLE_ID,
      }),
    } as Parameters<CreateWebhookTool['execute']>[0]);

    expect(result.success).toBe(true);
    expect(result.result).toMatchObject({
      secret: 'generated-secret',
      operations: ['person.created'],
    });
  });
});
