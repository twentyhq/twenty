import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { ViewFilterOperand } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { EditableRelationFilterChip } from '@/views/editable-chip/components/EditableRelationFilterChip';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
  fieldName: 'company',
});

const morphRelationField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('timelineActivity'),
  fieldName: 'target',
});

const currentRecordFilter: RecordFilter = {
  id: 'relation-filter',
  fieldMetadataId: companyField.id,
  operand: ViewFilterOperand.IS,
  value: JSON.stringify({
    selectedRecordIds: [],
    isCurrentRecordSelected: true,
  }),
  displayValue: '',
  type: 'RELATION',
  label: 'Company',
};

const meta: Meta<typeof EditableRelationFilterChip> = {
  title: 'Modules/Views/EditableRelationFilterChip',
  component: EditableRelationFilterChip,
  decorators: [
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    ComponentDecorator,
    IconsProviderDecorator,
  ],
  args: {
    recordFilter: currentRecordFilter,
    isEditorOpen: false,
    onClick: fn(),
    onRemove: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof EditableRelationFilterChip>;

export const ThroughRelatedField: Story = {
  args: {
    recordFilter: { ...currentRecordFilter, label: 'Company → Created by' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'Company → Created by' }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole('button', { name: 'This record' }),
    ).toBeVisible();
  },
};

export const EmptyConditionWithLeftoverValue: Story = {
  args: {
    recordFilter: {
      ...currentRecordFilter,
      operand: ViewFilterOperand.IS_EMPTY,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'is empty' }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'This record' }),
    ).not.toBeInTheDocument();
  },
};

export const MorphRelationField: Story = {
  args: {
    recordFilter: {
      ...currentRecordFilter,
      fieldMetadataId: morphRelationField.id,
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
      label: morphRelationField.label,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: morphRelationField.label }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'is not empty' }),
    ).toBeVisible();
  },
};
