import { Test } from '@nestjs/testing';

import { PageLayoutResetService } from 'src/engine/metadata-modules/page-layout/services/page-layout-reset.service';
import { ResetPageLayoutTool } from 'src/engine/metadata-modules/page-layout/tools/reset-page-layout.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const TARGET_ID = '20202020-ffff-4d02-bf25-6aeccf7ea419';

const buildPageLayoutResetService = () => ({
  resetPageLayoutToDefault: jest
    .fn()
    .mockResolvedValue({ id: TARGET_ID, name: 'Company page' }),
  resetPageLayoutTabToDefault: jest
    .fn()
    .mockResolvedValue({ id: TARGET_ID, title: 'Timeline' }),
  resetPageLayoutWidgetToDefault: jest
    .fn()
    .mockResolvedValue({ id: TARGET_ID, title: 'Fields' }),
});

const createTool = async (
  pageLayoutResetService: ReturnType<typeof buildPageLayoutResetService>,
) => {
  const module = await Test.createTestingModule({
    providers: [
      ResetPageLayoutTool,
      { provide: PageLayoutResetService, useValue: pageLayoutResetService },
    ],
  }).compile();

  return module.get(ResetPageLayoutTool);
};

describe('reset_page_layout tool', () => {
  it.each([
    ['PAGE_LAYOUT', 'resetPageLayoutToDefault', { name: 'Company page' }],
    ['PAGE_LAYOUT_TAB', 'resetPageLayoutTabToDefault', { title: 'Timeline' }],
    [
      'PAGE_LAYOUT_WIDGET',
      'resetPageLayoutWidgetToDefault',
      { title: 'Fields' },
    ],
  ] as const)(
    'resets only the %s it names',
    async (target, expectedMethod, expectedResult) => {
      const pageLayoutResetService = buildPageLayoutResetService();
      const tool = await createTool(pageLayoutResetService);

      const output = await tool.execute({
        context: { workspaceId: WORKSPACE_ID },
        input: tool.inputSchema.parse({ target, id: TARGET_ID }),
      });

      expect(output).toMatchObject({
        success: true,
        result: { target, id: TARGET_ID, ...expectedResult },
      });
      for (const [method, mock] of Object.entries(pageLayoutResetService)) {
        expect(mock).toHaveBeenCalledTimes(method === expectedMethod ? 1 : 0);
      }
      expect(pageLayoutResetService[expectedMethod]).toHaveBeenCalledWith({
        id: TARGET_ID,
        workspaceId: WORKSPACE_ID,
      });
    },
  );

  it('reports a custom layout that cannot be reset as a failure', async () => {
    const pageLayoutResetService = buildPageLayoutResetService();
    pageLayoutResetService.resetPageLayoutToDefault.mockRejectedValue(
      new Error(`Custom page layout "${TARGET_ID}" cannot be reset to default`),
    );
    const tool = await createTool(pageLayoutResetService);

    expect(
      await tool.execute({
        context: { workspaceId: WORKSPACE_ID },
        input: tool.inputSchema.parse({ target: 'PAGE_LAYOUT', id: TARGET_ID }),
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('cannot be reset to default'),
    });
  });

  it('rejects an unknown target', async () => {
    const tool = await createTool(buildPageLayoutResetService());

    expect(
      tool.inputSchema.safeParse({ target: 'DASHBOARD', id: TARGET_ID })
        .success,
    ).toBe(false);
  });
});
