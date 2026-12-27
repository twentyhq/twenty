import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { usePhonesField } from '@/object-record/record-field/ui/meta-types/hooks/usePhonesField';
import { getFieldInputEventContextProviderWithJestMocks } from '@/object-record/record-field/ui/meta-types/input/components/__stories__/utils/getFieldInputEventContextProviderWithJestMocks';
import { PhonesFieldInput } from '@/object-record/record-field/ui/meta-types/input/components/PhonesFieldInput';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldPhonesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { RECORD_TABLE_CELL_INPUT_ID_PREFIX } from '@/object-record/record-table/constants/RecordTableCellInputIdPrefix';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const { FieldInputEventContextProviderWithJestMocks, handleSubmitMocked } =
  getFieldInputEventContextProviderWithJestMocks();

const PhoneValueSetterEffect = ({ value }: { value: FieldPhonesValue }) => {
  const { setFieldValue, setDraftValue } = usePhonesField();

  useEffect(() => {
    setFieldValue(value);
    setDraftValue(value);
  }, [setFieldValue, value, setDraftValue]);

  return null;
};

const PhoneFieldValueGater = () => {
  const { fieldValue } = usePhonesField();

  return fieldValue ? <PhonesFieldInput /> : null;
};

type PhoneInputWithContextProps = {
  value: FieldPhonesValue;
  recordId?: string;
};

const PhoneInputWithContext = ({
  value,
  recordId = 'record-id',
}: PhoneInputWithContextProps) => {
  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();
  const instanceId = getRecordFieldInputInstanceId({
    recordId,
    fieldName: 'phones',
    prefix: RECORD_TABLE_CELL_INPUT_ID_PREFIX,
  });

  useEffect(() => {
    pushFocusItemToFocusStack({
      focusId: instanceId,
      component: {
        type: FocusComponentType.OPENED_FIELD_INPUT,
        instanceId: instanceId,
      },
    });
  }, [pushFocusItemToFocusStack, instanceId]);

  return (
    <RecordFieldComponentInstanceContext.Provider
      value={{
        instanceId: instanceId,
      }}
    >
      <FieldContext.Provider
        value={{
          fieldDefinition: {
            fieldMetadataId: 'phones',
            label: 'Phones',
            type: FieldMetadataType.PHONES,
            iconName: 'IconMail',
            metadata: {
              fieldName: 'phones',
              placeHolder: 'Phone',
              objectMetadataNameSingular: 'company',
            },
          },
          recordId,
          isLabelIdentifier: false,
          isRecordFieldReadOnly: false,
          useUpdateRecord: () => [() => {}, { loading: false }],
        }}
      >
        <FieldInputEventContextProviderWithJestMocks>
          <PhoneValueSetterEffect value={value} />
          <PhoneFieldValueGater />
        </FieldInputEventContextProviderWithJestMocks>
      </FieldContext.Provider>
    </RecordFieldComponentInstanceContext.Provider>
  );
};

const meta: Meta<typeof PhoneInputWithContext> = {
  title: 'UI/Input/PhonesFieldInput',
  component: PhoneInputWithContext,
  decorators: [],
};

export default meta;
type Story = StoryObj<typeof PhoneInputWithContext>;

export const Default: Story = {
  args: {
    value: {
      primaryPhoneCountryCode: 'FR',
      primaryPhoneNumber: '642646272',
      primaryPhoneCallingCode: '+33',
      additionalPhones: [
        {
          countryCode: 'FR',
          number: '642646273',
          callingCode: '+33',
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const addButton = await canvas.findByText('Add Phone');
    await userEvent.click(addButton);

    const input = await canvas.findByPlaceholderText('Phone');
    await userEvent.type(input, '+33642646274{enter}');

    const newPhoneElement = await canvas.findByText('+33 6 42 64 62 74');
    expect(newPhoneElement).toBeVisible();
  },
};

export const TrimInput: Story = {
  args: {
    value: {
      primaryPhoneCountryCode: 'FR',
      primaryPhoneNumber: '642646272',
      primaryPhoneCallingCode: '+33',
      additionalPhones: [
        {
          countryCode: 'FR',
          number: '642646273',
          callingCode: '+33',
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const addButton = await canvas.findByText('Add Phone');
    await userEvent.click(addButton);

    const input = await canvas.findByPlaceholderText('Phone');
    await userEvent.type(input, '+33642646274  {enter}');

    const newPhoneElement = await canvas.findByText('+33 6 42 64 62 74');
    expect(newPhoneElement).toBeVisible();
  },
};

export const CountryPickerReopensOnEnter: Story = {
  args: {
    value: {
      primaryPhoneCountryCode: 'FR',
      primaryPhoneNumber: '642646272',
      primaryPhoneCallingCode: '+33',
      additionalPhones: [],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Add Phone'));
    const trigger = await canvas.findByRole('button', { name: 'Country' });

    await userEvent.click(trigger);
    await body.findByRole('dialog', { name: 'Country' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());

    await userEvent.keyboard('{Enter}');

    const reopenedPopup = await body.findByRole('dialog', { name: 'Country' });
    await waitFor(() => expect(reopenedPopup).toBeVisible());
    expect(canvas.getByPlaceholderText('Phone')).toBeVisible();
    await userEvent.keyboard('{Escape}');
  },
};

export const CanNotSetPrimaryLinkAsPrimaryLink: Story = {
  args: {
    value: {
      primaryPhoneCountryCode: 'FR',
      primaryPhoneNumber: '642646272',
      primaryPhoneCallingCode: '+33',
      additionalPhones: [],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const primaryPhone = await canvas.findByText('+33 6 42 64 62 72');
    expect(primaryPhone).toBeVisible();

    await userEvent.hover(primaryPhone);

    const openDropdownButtons = await canvas.findAllByRole('button', {
      name: 'More options',
      expanded: false,
    });
    await userEvent.click(openDropdownButtons[0]);

    const editOption = await within(
      canvasElement.ownerDocument.body,
    ).findByRole('menuitem', { name: 'Edit' });

    expect(editOption).toBeVisible();

    const setPrimaryOption = within(
      canvasElement.ownerDocument.body,
    ).queryByRole('menuitem', { name: 'Set as Primary' });

    expect(setPrimaryOption).not.toBeInTheDocument();
  },
};

export const CountryChangePreservesStoredPhoneFields: Story = {
  args: {
    value: {
      primaryPhoneCountryCode: 'FR',
      primaryPhoneNumber: '642646272',
      primaryPhoneCallingCode: '+33',
      additionalPhones: [],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.hover(await canvas.findByText('+33 6 42 64 62 72'));
    await userEvent.click(
      canvas.getByRole('button', { name: 'More options', expanded: false }),
    );
    await userEvent.click(await body.findByRole('menuitem', { name: 'Edit' }));
    const phoneInput = await canvas.findByPlaceholderText('Phone');
    expect(phoneInput).toHaveValue('+33 6 42 64 62 72');
    await userEvent.click(canvas.getByRole('button', { name: 'Country' }));
    const popup = await body.findByRole('dialog', { name: 'Country' });
    await userEvent.type(
      within(popup).getByRole('searchbox', { name: 'Search' }),
      'germany',
    );
    await userEvent.click(
      await within(popup).findByRole('option', { name: 'Germany (+49)' }),
    );
    await waitFor(() => expect(popup).not.toBeInTheDocument());
    await waitFor(() => expect(phoneInput).toHaveFocus());
    expect(phoneInput).toHaveValue('+49');
    await userEvent.type(phoneInput, '30123456');
    await userEvent.click(canvas.getByRole('button', { name: 'Save item' }));

    expect(handleSubmitMocked).toHaveBeenLastCalledWith({
      newValue: {
        primaryPhoneCountryCode: 'DE',
        primaryPhoneNumber: '30123456',
        primaryPhoneCallingCode: '+49',
        primaryPhoneCategory: null,
        additionalPhones: [],
      },
      skipClose: true,
    });
    expect(canvas.getByRole('link', { name: /49/ })).toHaveAttribute(
      'href',
      'tel:+4930123456',
    );
  },
};
