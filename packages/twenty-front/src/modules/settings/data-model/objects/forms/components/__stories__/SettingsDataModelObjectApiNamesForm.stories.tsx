import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { FormProviderDecorator } from '~/testing/decorators/FormProviderDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';

import { SettingsDataModelObjectApiNamesForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectApiNamesForm';
import { ComponentDecorator } from 'twenty-ui/testing';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const mockedCompanyObjectMetadataItem =
  getTestEnrichedObjectMetadataItemsMock().find(
    (item) => item.nameSingular === 'company',
  );

const StyledContainer = styled.div`
  flex: 1;
`;

const meta: Meta<typeof SettingsDataModelObjectApiNamesForm> = {
  title:
    'Modules/Settings/DataModel/Objects/Forms/SettingsDataModelObjectApiNamesForm',
  component: SettingsDataModelObjectApiNamesForm,
  decorators: [
    (Story) => (
      <StyledContainer>
        <Story />
      </StyledContainer>
    ),
    FormProviderDecorator,
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  parameters: {
    container: { width: 520 },
  },
};

export default meta;
type Story = StoryObj<typeof SettingsDataModelObjectApiNamesForm>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const syncSwitch = await canvas.findByRole('switch', {
      name: 'Synchronize Objects Labels and API Names',
    });

    expect(canvas.queryByText('API Name (Singular)')).not.toBeInTheDocument();

    await userEvent.click(syncSwitch);

    await waitFor(() => {
      expect(canvas.getByText('API Name (Singular)')).toBeVisible();
      expect(canvas.getByText('API Name (Plural)')).toBeVisible();
    });
  },
};

export const WithoutSyncSwitch: Story = {
  args: {
    objectMetadataItem: mockedCompanyObjectMetadataItem,
    isSyncSwitchShown: false,
    disableEdition: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('API Name (Singular)')).toBeVisible();
    expect(canvas.queryByRole('switch')).not.toBeInTheDocument();
  },
};
