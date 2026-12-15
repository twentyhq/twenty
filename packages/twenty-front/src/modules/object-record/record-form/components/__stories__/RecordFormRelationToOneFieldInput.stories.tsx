import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { RecordFormRelationToOneFieldInput } from '@/object-record/record-form/components/RecordFormRelationToOneFieldInput';
import { RecordCreationFormContextProvider } from '@/object-record/record-form/contexts/RecordCreationFormContext';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const CREATED_COMPANY_ID = '6c3f0c2e-7a4f-4b8e-9d0a-1f2e3d4c5b6a';

const requestRecordCreation = fn(async () => ({
  __typename: 'Company',
  id: CREATED_COMPANY_ID,
  name: 'Port of Algeciras',
}));

const meta: Meta<typeof RecordFormRelationToOneFieldInput> = {
  title: 'Modules/ObjectRecord/RecordForm/RecordFormRelationToOneFieldInput',
  component: RecordFormRelationToOneFieldInput,
  parameters: {
    msw: graphqlMocks,
  },
  args: {
    label: 'Company',
    relationObjectNameSingular: 'company',
    onChange: fn(),
    onClear: fn(),
  },
  decorators: [
    (Story) => (
      <RecordCreationFormContextProvider
        value={{
          requestRecordCreation,
          settleRecordCreationDraft: fn(async () => ({})),
        }}
      >
        <Story />
      </RecordCreationFormContextProvider>
    ),
    ObjectMetadataItemsDecorator,
    ComponentDecorator,
    WorkspaceDecorator,
    ToastDecorator,
  ],
};

export default meta;

type Story = StoryObj<typeof RecordFormRelationToOneFieldInput>;

export const AddNew: Story = {
  play: async ({ canvasElement, args }) => {
    requestRecordCreation.mockClear();

    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByRole('button'));

    await userEvent.click(await body.findByPlaceholderText('Search'));
    await userEvent.paste('Port of Algeciras');
    await userEvent.click(await body.findByRole('button', { name: 'Add New' }));

    await waitFor(() =>
      expect(requestRecordCreation).toHaveBeenCalledWith(
        expect.objectContaining({
          canCreateAnother: false,
          initialDraftRecord: expect.objectContaining({
            name: 'Port of Algeciras',
          }),
        }),
      ),
    );
    await expect(args.onChange).toHaveBeenCalledWith(CREATED_COMPANY_ID);
  },
};
