import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FRONT_COMPONENT_CONTEXT_KEY } from '@/sdk/front-component/constants/front-component-context-key';
import { frontComponentHostCommunicationApi } from '@/sdk/front-component/globals/frontComponentHostCommunicationApi';
import { useToolCallRequestPager } from '@/sdk/front-component/hooks/useToolCallRequestPager';
import { type FrontComponentExecutionContext } from '@/sdk/front-component/types/FrontComponentExecutionContext';
import { type FrontComponentToolCallRequestPager } from '@/sdk/front-component/types/FrontComponentToolCallRequestPager';

const TOOL_CALL_REQUEST_PAGER: FrontComponentToolCallRequestPager = {
  index: 1,
  count: 3,
  positionText: '2/3',
  previousLabel: 'Previous request',
  nextLabel: 'Next request',
  'aria-label': 'Requests',
};

const renderUseToolCallRequestPager = (
  toolCallRequestPager?: FrontComponentToolCallRequestPager,
) => {
  const executionContext: FrontComponentExecutionContext = {
    frontComponentId: 'front-component-id',
    userId: 'user-id',
    recordId: null,
    selectedRecordIds: [],
    timelineActivityId: null,
    colorScheme: 'light',
    toolCallRequestPager,
  };

  (globalThis as Record<string, unknown>)[FRONT_COMPONENT_CONTEXT_KEY] =
    executionContext;

  let pager: ReturnType<typeof useToolCallRequestPager> = null;

  const ToolCallRequestPagerReader = () => {
    pager = useToolCallRequestPager();

    return null;
  };

  renderToStaticMarkup(<ToolCallRequestPagerReader />);

  return pager as ReturnType<typeof useToolCallRequestPager>;
};

afterEach(() => {
  delete (globalThis as Record<string, unknown>)[FRONT_COMPONENT_CONTEXT_KEY];
  frontComponentHostCommunicationApi.changeToolCallRequestIndex = undefined;
});

describe('useToolCallRequestPager', () => {
  it('returns no pager when the tool call is the only request', () => {
    expect(renderUseToolCallRequestPager()).toBeNull();
  });

  it('returns the position of the request among the others', () => {
    expect(
      renderUseToolCallRequestPager(TOOL_CALL_REQUEST_PAGER),
    ).toMatchObject(TOOL_CALL_REQUEST_PAGER);
  });

  it('asks the host to show another request', async () => {
    const changeToolCallRequestIndex = vi.fn().mockResolvedValue(undefined);
    frontComponentHostCommunicationApi.changeToolCallRequestIndex =
      changeToolCallRequestIndex;

    await renderUseToolCallRequestPager(TOOL_CALL_REQUEST_PAGER)?.onIndexChange(
      2,
    );

    expect(changeToolCallRequestIndex.mock.calls).toEqual([[2]]);
  });

  it('fails when the host does not support paging', () => {
    const pager = renderUseToolCallRequestPager(TOOL_CALL_REQUEST_PAGER);

    expect(() => pager?.onIndexChange(2)).toThrow(
      'changeToolCallRequestIndexFunction is not set',
    );
  });
});
