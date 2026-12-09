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

const StyledPane = styled.div`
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
    <StyledPanes
      ref={panesRef}
      widthInPixels={panesWidth}
      data-testid="split-view-panes"
    >
      <StyledPane id="list-pane">List</StyledPane>
      <SplitViewListPaneResizeHandle
        objectNamePlural="companies"
        panesRef={panesRef}
        listPaneId="list-pane"
      />
      <StyledPane>Record</StyledPane>
    </StyledPanes>
  );
};

const getListPaneWidth = (canvasElement: HTMLElement) =>
  within(canvasElement)
    .getByTestId('split-view-panes')
    .style.getPropertyValue(SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE);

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

    await waitFor(() => expect(getListPaneWidth(canvasElement)).toBe('400px'));

    await userEvent.tab();
    await expect(resizeHandle).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '410');
    await waitFor(() => expect(getListPaneWidth(canvasElement)).toBe('410px'));

    await userEvent.keyboard('{End}');
    await waitFor(() => expect(getListPaneWidth(canvasElement)).toBe('600px'));

    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(getListPaneWidth(canvasElement)).toBe('320px'));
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
    await waitFor(() => expect(getListPaneWidth(canvasElement)).toBe('380px'));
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
    await waitFor(() => expect(getListPaneWidth(canvasElement)).toBe('410px'));
  },
};
