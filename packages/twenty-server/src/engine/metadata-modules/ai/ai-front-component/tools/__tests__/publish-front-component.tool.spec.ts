import { Test } from '@nestjs/testing';
import { PUBLISH_FRONT_COMPONENT_TOOL_NAME } from 'twenty-shared/ai';

import { AiFrontComponentService } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.service';
import { PublishFrontComponentTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/publish-front-component.tool';

describe('PublishFrontComponentTool', () => {
  const input = {
    draftId: '20202020-0000-4000-8000-000000000001',
    checksum: 'a'.repeat(64),
  };
  const member = { workspaceId: 'workspace', userWorkspaceId: 'member' };
  const publish = jest
    .fn()
    .mockResolvedValue({ frontComponentId: input.draftId });
  let tool: PublishFrontComponentTool;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PublishFrontComponentTool,
        { provide: AiFrontComponentService, useValue: { publish } },
      ],
    }).compile();

    tool = moduleRef.get(PublishFrontComponentTool);
  });

  it.each([
    { ...member, isMcpClientCall: true },
    {
      ...member,
      threadId: 'thread',
      approvedToolName: PUBLISH_FRONT_COMPONENT_TOOL_NAME,
    },
  ])(
    'forwards the exact revision and caller for MCP or approved chat %#',
    async (context) => {
      const output = await tool.execute({ input, context });

      expect(output.success).toBe(true);
      expect(publish).toHaveBeenCalledWith({ ...input, context });
    },
  );

  it('still requires a proposal in chat', async () => {
    const output = await tool.execute({
      input,
      context: { ...member, threadId: 'thread' },
    });

    expect(output.success).toBe(false);
    expect(output.error).toContain('propose_tool_call');
    expect(publish).not.toHaveBeenCalled();
  });
});
