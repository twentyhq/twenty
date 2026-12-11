import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@ui/primitives/input/Button/Button';

import { ApprovalCard } from '../ApprovalCard';
import styles from '../ApprovalCard.module.scss';
import { ApprovalCardPagerProvider } from '../ApprovalCardPagerProvider';

runComponentConformance({
  name: 'ApprovalCard',
  element: (
    <ApprovalCard title="Decline booking" actions={<Button>Decline</Button>}>
      Intro call
    </ApprovalCard>
  ),
  refInstanceOf: HTMLDivElement,
  ownClassName: styles.root,
});

describe('ApprovalCard in a front component', () => {
  const stubFrontComponentSandbox = (index: number) => {
    const executionContextListeners = new Set<() => void>();
    const changeToolCallRequestIndex = vi.fn();
    const setToolCallRequestIndex = (requestIndex: number) =>
      vi.stubGlobal('__twentySdkExecutionContext__', {
        toolCallRequestPager: {
          index: requestIndex,
          count: 3,
          positionText: `${requestIndex + 1}/3`,
          previousLabel: 'Previous request',
          nextLabel: 'Next request',
        },
      });

    vi.stubGlobal('__twentySdkContextListeners__', executionContextListeners);
    vi.stubGlobal('frontComponentHostCommunicationApi', {
      changeToolCallRequestIndex,
    });
    setToolCallRequestIndex(index);

    return {
      changeToolCallRequestIndex,
      showToolCallRequest: (requestIndex: number) => {
        setToolCallRequestIndex(requestIndex);
        executionContextListeners.forEach((listener) => listener());
      },
    };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the request pager the host sets and asks the host to page', async () => {
    const { changeToolCallRequestIndex, showToolCallRequest } =
      stubFrontComponentSandbox(1);

    render(
      <ApprovalCard title="Send email" actions={<Button>Send</Button>}>
        Welcome aboard
      </ApprovalCard>,
    );

    expect(screen.getByText('2/3')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));

    expect(changeToolCallRequestIndex.mock.calls).toEqual([[2]]);

    act(() => showToolCallRequest(2));

    expect(screen.getByText('3/3')).toBeVisible();
  });

  it('draws the request pager on the outermost card only', () => {
    stubFrontComponentSandbox(0);

    render(
      <ApprovalCard title="Send email">
        <ApprovalCard title="Sent">Welcome aboard</ApprovalCard>
      </ApprovalCard>,
    );

    expect(
      screen.getAllByRole('button', { name: 'Next request' }),
    ).toHaveLength(1);
  });

  it('lets a pager provider replace the request pager', () => {
    stubFrontComponentSandbox(0);

    render(
      <ApprovalCardPagerProvider pager={null}>
        <ApprovalCard title="Send email">Welcome aboard</ApprovalCard>
      </ApprovalCardPagerProvider>,
    );

    expect(
      screen.queryByRole('button', { name: 'Next request' }),
    ).not.toBeInTheDocument();
  });
});
