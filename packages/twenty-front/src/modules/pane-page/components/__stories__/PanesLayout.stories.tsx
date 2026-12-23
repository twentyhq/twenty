import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { DirectionProvider } from 'twenty-ui/primitives/layout';
import { ComponentDecorator } from 'twenty-ui/testing';

import { PanesLayout } from '@/pane-page/components/PanesLayout';
import { SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewPaneWidthConstraints';
import { splitViewFirstPaneWidthFamilyState } from '@/pane-page/states/splitViewFirstPaneWidthFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';

const companiesListPaneWidthAtom =
  splitViewFirstPaneWidthFamilyState.atomFamily('companies');
const standalonePaneWidthAtom =
  splitViewFirstPaneWidthFamilyState.atomFamily(null);

const StyledPanes = styled.div<{ widthInPixels: number }>`
  display: flex;
  height: 240px;
  width: ${({ widthInPixels }) => widthInPixels}px;
`;

const StyledPane = styled.div`
  flex: 1 1 0;
`;

type PanesLayoutStoryProps = {
  panesWidth: number;
  splitViewOriginListObjectNamePlural?: string;
};

const PanesLayoutStory = ({
  panesWidth,
  splitViewOriginListObjectNamePlural,
}: PanesLayoutStoryProps) => (
  <StyledPanes widthInPixels={panesWidth}>
    <PanesLayout
      splitViewOriginListObjectNamePlural={splitViewOriginListObjectNamePlural}
      firstPane={<StyledPane>First pane</StyledPane>}
      secondPane={<StyledPane>Record</StyledPane>}
    />
  </StyledPanes>
);

const getResizeHandle = (canvasElement: HTMLElement) =>
  within(canvasElement).getByRole('separator', { name: 'Resize split view' });

const expectFirstPaneWidth = ({
  canvasElement,
  width,
}: {
  canvasElement: HTMLElement;
  width: string;
}) =>
  waitFor(() =>
    expect(within(canvasElement).getByText('First pane')).toHaveStyle({
      width,
    }),
  );

const meta: Meta<typeof PanesLayoutStory> = {
  title: 'Modules/PanePage/PanesLayout',
  component: PanesLayoutStory,
  decorators: [ComponentDecorator],
  args: { panesWidth: 1000, splitViewOriginListObjectNamePlural: 'companies' },
  beforeEach: () => {
    jotaiStore.set(standalonePaneWidthAtom, null);
    jotaiStore.set(
      companiesListPaneWidthAtom,
      SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS.listDefault,
    );
  },
};

export default meta;
type Story = StoryObj<typeof PanesLayoutStory>;

export const ResizesWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const resizeHandle = getResizeHandle(canvasElement);

    await expectFirstPaneWidth({ canvasElement, width: '400px' });
    await waitFor(() =>
      expect(resizeHandle).toHaveAttribute('aria-valuenow', '400'),
    );

    await userEvent.tab();
    await expect(resizeHandle).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '410');
    await expectFirstPaneWidth({ canvasElement, width: '410px' });

    await userEvent.keyboard('{End}');
    await expectFirstPaneWidth({ canvasElement, width: '680px' });
    await expect(within(canvasElement).getByText('Record')).toHaveStyle({
      width: '320px',
    });

    await userEvent.keyboard('{Home}');
    await expectFirstPaneWidth({ canvasElement, width: '320px' });
    await expect(jotaiStore.get(companiesListPaneWidthAtom)).toBe(320);

    await userEvent.dblClick(resizeHandle);
    await expectFirstPaneWidth({ canvasElement, width: '400px' });
    await expect(jotaiStore.get(companiesListPaneWidthAtom)).toBeNull();
  },
};

export const TwoRecordsWithoutAList: Story = {
  args: { splitViewOriginListObjectNamePlural: undefined },
  play: async ({ canvasElement }) => {
    await expectFirstPaneWidth({ canvasElement, width: '500px' });
    await waitFor(() =>
      expect(getResizeHandle(canvasElement)).toHaveAttribute(
        'aria-valuenow',
        '500',
      ),
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await expectFirstPaneWidth({ canvasElement, width: '510px' });
    await expect(jotaiStore.get(standalonePaneWidthAtom)).toBe(510);
    await expect(jotaiStore.get(companiesListPaneWidthAtom)).toBe(400);
  },
};

export const LeavesRoomForTheRecord: Story = {
  args: { panesWidth: 700 },
  play: async ({ canvasElement }) => {
    const resizeHandle = getResizeHandle(canvasElement);

    await waitFor(() =>
      expect(resizeHandle).toHaveAttribute('aria-valuemax', '380'),
    );
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '380');
    await expectFirstPaneWidth({ canvasElement, width: '380px' });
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
    const resizeHandle = getResizeHandle(canvasElement);

    await expectFirstPaneWidth({ canvasElement, width: '400px' });
    await waitFor(() =>
      expect(resizeHandle).toHaveAttribute('aria-valuenow', '400'),
    );
    await userEvent.tab();
    await expect(resizeHandle).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '410');
    await expectFirstPaneWidth({ canvasElement, width: '410px' });
  },
};
