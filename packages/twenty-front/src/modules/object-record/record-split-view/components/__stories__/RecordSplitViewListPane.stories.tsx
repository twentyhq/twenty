import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type ComponentProps, useRef } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { DirectionProvider } from 'twenty-ui/primitives/layout';
import { ComponentDecorator } from 'twenty-ui/testing';

import { RecordSplitViewListPane } from '@/object-record/record-split-view/components/RecordSplitViewListPane';
import { RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneConstraints';
import { recordSplitViewListPaneWidthFamilyState } from '@/object-record/record-split-view/states/recordSplitViewListPaneWidthFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');

const companyListPaneWidthAtom =
  recordSplitViewListPaneWidthFamilyState.atomFamily(
    companyObjectMetadataItem.id,
  );

const StyledSplitView = styled.div<{ widthInPixels: number }>`
  display: flex;
  height: 240px;
  width: ${({ widthInPixels }) => widthInPixels}px;
`;

const StyledRecordPane = styled.div`
  flex: 1;
`;

type RecordSplitViewListPaneStoryProps = Omit<
  ComponentProps<typeof RecordSplitViewListPane>,
  'splitViewRef'
> & {
  splitViewWidth: number;
};

const RecordSplitViewListPaneStory = ({
  splitViewWidth,
  ...recordSplitViewListPaneProps
}: RecordSplitViewListPaneStoryProps) => {
  const splitViewRef = useRef<HTMLDivElement>(null);

  return (
    <StyledSplitView ref={splitViewRef} widthInPixels={splitViewWidth}>
      <RecordSplitViewListPane
        {...recordSplitViewListPaneProps}
        splitViewRef={splitViewRef}
      />
      <StyledRecordPane>Record</StyledRecordPane>
    </StyledSplitView>
  );
};

const meta: Meta<typeof RecordSplitViewListPaneStory> = {
  title: 'Modules/ObjectRecord/RecordSplitView/RecordSplitViewListPane',
  component: RecordSplitViewListPaneStory,
  decorators: [ComponentDecorator],
  args: {
    objectMetadataItem: companyObjectMetadataItem,
    isRecordOpen: true,
    isListShown: true,
    children: 'List',
    splitViewWidth: 1000,
  },
  beforeEach: () => {
    jotaiStore.set(
      companyListPaneWidthAtom,
      RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS.default,
    );
  },
};

export default meta;
type Story = StoryObj<typeof RecordSplitViewListPaneStory>;

export const ResizesWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const listPane = canvas.getByRole('region', { name: 'Companies' });
    const resizeHandle = canvas.getByRole('separator', {
      name: 'Resize list',
    });

    await expect(listPane).toHaveStyle({ width: '400px' });

    await userEvent.tab();
    await expect(resizeHandle).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '410');
    await expect(listPane).toHaveStyle({ width: '410px' });

    await userEvent.keyboard('{End}');
    await expect(listPane).toHaveStyle({ width: '600px' });

    await userEvent.keyboard('{Home}');
    await expect(listPane).toHaveStyle({ width: '320px' });
    await expect(jotaiStore.get(companyListPaneWidthAtom)).toBe(320);
  },
};

export const LeavesRoomForTheRecord: Story = {
  args: { splitViewWidth: 700 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const listPane = canvas.getByRole('region', { name: 'Companies' });
    const resizeHandle = canvas.getByRole('separator', {
      name: 'Resize list',
    });

    await waitFor(() =>
      expect(resizeHandle).toHaveAttribute('aria-valuemax', '380'),
    );
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '380');
    await expect(listPane).toHaveStyle({ width: '380px' });
    await expect(jotaiStore.get(companyListPaneWidthAtom)).toBe(400);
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
    const canvas = within(canvasElement);
    const listPane = canvas.getByRole('region', { name: 'Companies' });
    const resizeHandle = canvas.getByRole('separator', {
      name: 'Resize list',
    });

    await userEvent.tab();
    await expect(resizeHandle).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', '410');
    await expect(listPane).toHaveStyle({ width: '410px' });
  },
};
