import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';

import { RecordDetailRelationSingleRecordPickerDropdown } from '@/object-record/record-field-list/record-detail-section/relation/components/RecordDetailRelationSingleRecordPickerDropdown';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';

const [selectedCompany] = mockedCompanyRecords;

const meta: Meta<typeof RecordDetailRelationSingleRecordPickerDropdown> = {
  title:
    'Modules/ObjectRecord/RecordFieldList/RecordDetailRelationSingleRecordPickerDropdown',
  component: RecordDetailRelationSingleRecordPickerDropdown,
  decorators: [
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
  ],
  args: {
    dropdownId: 'record-detail-relation-picker',
    dropdownTriggerClickableComponent: <button>Edit relation</button>,
    objectNameSingulars: [StandardObjectNameSingular.Company],
    selectedRecordId: selectedCompany.id,
    onMorphItemSelected: fn(),
  },
  parameters: {
    msw: graphqlMocks,
  },
};

export default meta;
type Story = StoryObj<typeof RecordDetailRelationSingleRecordPickerDropdown>;

export const ReopenedAfterRelationIsCleared: Story = {
  render: (args) => {
    const [selectedRecordId, setSelectedRecordId] = useState(
      args.selectedRecordId,
    );

    return (
      <>
        <button onClick={() => setSelectedRecordId(undefined)}>
          Clear relation
        </button>
        <RecordDetailRelationSingleRecordPickerDropdown
          dropdownId={args.dropdownId}
          dropdownTriggerClickableComponent={
            args.dropdownTriggerClickableComponent
          }
          objectNameSingulars={args.objectNameSingulars}
          selectedRecordId={selectedRecordId}
          onMorphItemSelected={args.onMorphItemSelected}
        />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Edit relation'));
    await waitFor(() =>
      expect(
        body.queryAllByRole('option', { selected: true }),
      ).not.toHaveLength(0),
    );

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body.queryAllByRole('option')).toHaveLength(0));

    await userEvent.click(canvas.getByText('Clear relation'));
    await userEvent.click(canvas.getByText('Edit relation'));
    await body.findAllByRole('option');
    await expect(
      body.queryAllByRole('option', { selected: true }),
    ).toHaveLength(0);
  },
};
