import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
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

const StyledSplitView = styled.div`
  display: flex;
  height: 240px;
  width: 1000px;
`;

const StyledRecordPane = styled.div`
  flex: 1;
`;

const meta: Meta<typeof RecordSplitViewListPane> = {
  title: 'Modules/ObjectRecord/RecordSplitView/RecordSplitViewListPane',
  component: RecordSplitViewListPane,
  decorators: [ComponentDecorator],
  args: {
    objectMetadataItem: companyObjectMetadataItem,
    isRecordOpen: true,
    isListShown: true,
    children: 'List',
  },
  beforeEach: () => {
    jotaiStore.set(
      companyListPaneWidthAtom,
      RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS.default,
    );
  },
  render: (args) => (
    <StyledSplitView>
      <RecordSplitViewListPane {...args} />
      <StyledRecordPane>Record</StyledRecordPane>
    </StyledSplitView>
  ),
};

export default meta;
type Story = StoryObj<typeof RecordSplitViewListPane>;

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
