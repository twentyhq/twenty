import { Test } from '@nestjs/testing';

import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { DeletePageLayoutTabTool } from 'src/engine/metadata-modules/page-layout/tools/delete-page-layout-tab.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const TAB_ID = '20202020-ffff-4d02-bf25-6aeccf7ea419';

const createTool = async ({ isDeactivated }: { isDeactivated: boolean }) => {
  const pageLayoutTabService = {
    findByIdOrThrow: jest
      .fn()
      .mockResolvedValue({ id: TAB_ID, title: 'Timeline' }),
    remove: jest.fn().mockResolvedValue({ isDeactivated }),
  };
  const module = await Test.createTestingModule({
    providers: [
      DeletePageLayoutTabTool,
      { provide: PageLayoutTabService, useValue: pageLayoutTabService },
    ],
  }).compile();

  return { tool: module.get(DeletePageLayoutTabTool), pageLayoutTabService };
};

describe('delete_page_layout_tab tool', () => {
  it.each([
    [false, 'Tab "Timeline" deleted'],
    [true, 'reset_page_layout on it or its page layout brings it back'],
  ])('reports isDeactivated %s', async (isDeactivated, expectedMessage) => {
    const { tool, pageLayoutTabService } = await createTool({
      isDeactivated,
    });

    const output = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({ id: TAB_ID }),
    });

    expect(output).toMatchObject({
      success: true,
      message: expect.stringContaining(expectedMessage),
      result: { id: TAB_ID, title: 'Timeline', isDeactivated },
    });
    expect(pageLayoutTabService.findByIdOrThrow).toHaveBeenCalledTimes(1);
    expect(pageLayoutTabService.findByIdOrThrow).toHaveBeenCalledWith({
      id: TAB_ID,
      workspaceId: WORKSPACE_ID,
    });
    expect(pageLayoutTabService.remove).toHaveBeenCalledTimes(1);
    expect(pageLayoutTabService.remove).toHaveBeenCalledWith({
      id: TAB_ID,
      workspaceId: WORKSPACE_ID,
    });
  });
});
