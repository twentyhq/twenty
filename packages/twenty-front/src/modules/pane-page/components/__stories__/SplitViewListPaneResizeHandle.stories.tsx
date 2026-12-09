import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useRef } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { DirectionProvider } from 'twenty-ui/primitives/layout';
import { ComponentDecorator } from 'twenty-ui/testing';

import { SplitViewListPaneResizeHandle } from '@/pane-page/components/SplitViewListPaneResizeHandle';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE } from '@/pane-page/constants/SplitViewListPaneWidthCssVariable';
import { splitViewListPaneWidthFamilyState } from '@/pane-page/states/splitViewListPaneWidthFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const companiesListPaneWidthAtom =
  splitViewListPaneWidthFamilyState.atomFamily('companies');

const StyledPanes = styled.div<{ widthInPixels: number }>`
  display: flex;
  height: 240px;
  width: ${({ widthInPixels }) => widthInPixels}px;
`;

const StyledListPane = styled.div`
  flex: 0 0 var(${SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE});
`;

const StyledRecordPane = styled.div`
  flex: 1 1 0;
`;

type SplitViewListPaneResizeHandleStoryProps = {
  panesWidth: number;
};

const SplitViewListPaneResizeHandleStory = ({
  panesWidth,
}: SplitViewListPaneResizeHandleStoryProps) => {
  const panesRef = useRef<HTMLDivElement>(null);

  return (
    <StyledPanes ref={panesRef} widthInPixels={panesWidth}>
      <StyledListPane id="list-pane">List</StyledListPane>
      <SplitViewListPaneResizeHandle
        objectNamePlural="companies"
        panesRef={panesRef}
        listPaneId="list-pane"
      />
      <StyledRecordPane>Record</StyledRecordPane>
    </StyledPanes>
  );
};

const expectListPaneWidth = (canvasElement: HTMLElement, width: string) =>
  waitFor(() =>
    expect(within(canvasElement).getByText('List')).toHaveStyle({ width }),
  );

const meta: Meta<typeof SplitViewListPaneResizeHandleStory> = {
  title: 'Modules/PanePage/SplitViewListPaneResizeHandle',
  component: SplitViewListPaneResizeHandleStory,
  decorators: [ComponentDecorator],
  args: { panesWidth: 1000 },
  beforeEach: () => {
    jotaiStore.set(
      companiesListPaneWidthAtom,
      SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.default,
    );
  },
};

export default meta;
type Story = StoryObj<typeof SplitViewListPaneResizeHandleStory>;

export const ResizesWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const resizeHandle = within(canvasElement).getByRole('separator', {
      name: 'Resize list',
    });

    await expectListPaneWidth(canvasElement, '400px');

    await userEvent.tab();
    await expect(resizeHandle).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '410');
    await expectListPaneWidth(canvasElement, '410px');

    await userEvent.keyboard('{End}');
    await expectListPaneWidth(canvasElement, '600px');

    await userEvent.keyboard('{Home}');
    await expectListPaneWidth(canvasElement, '320px');
    await expect(jotaiStore.get(companiesListPaneWidthAtom)).toBe(320);
  },
};

export const LeavesRoomForTheRecord: Story = {
  args: { panesWidth: 700 },
  play: async ({ canvasElement }) => {
    const resizeHandle = within(canvasElement).getByRole('separator', {
      name: 'Resize list',
    });

    await waitFor(() =>
      expect(resizeHandle).toHaveAttribute('aria-valuemax', '380'),
    );
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '380');
    await expectListPaneWidth(canvasElement, '380px');
    await expect(jotaiStore.get(companiesListPaneWidthAtom)).toBe(400);
  },
};

export const ResizesRightToLeft: Story = {
  decorators: [
    (Story) => (
      <DirectionProvider direction="rtl">
        <div dir="rtl">
          <Story />
        </div>
      </DirectionProvider>
    ),
  ],
  play: async ({ canvasElement }) => {
    const resizeHandle = within(canvasElement).getByRole('separator', {
      name: 'Resize list',
    });

    await userEvent.tab();
    await expect(resizeHandle).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '410');
    await expectListPaneWidth(canvasElement, '410px');
  },
};
