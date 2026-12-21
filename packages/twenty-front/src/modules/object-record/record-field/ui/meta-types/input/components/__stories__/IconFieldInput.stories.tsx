import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useStore } from 'jotai';
import { useContext, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from 'twenty-ui/primitives/input';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import {
  FieldInputEventContext,
  type FieldInputEvent,
} from '@/object-record/record-field/ui/contexts/FieldInputEventContext';
import { IconFieldDisplay } from '@/object-record/record-field/ui/meta-types/display/components/IconFieldDisplay';
import { IconFieldInput } from '@/object-record/record-field/ui/meta-types/input/components/IconFieldInput';
import { recordStoreFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreFamilySelector';
import { FieldInputAnchorDecorator } from '~/testing/decorators/FieldInputAnchorDecorator';
import { getIconFieldDecorator } from '~/testing/decorators/getIconFieldDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';

type IconFieldInputExampleProps = {
  onSubmit: FieldInputEvent;
  onCancel: () => void;
};

const IconFieldInputExample = ({
  onSubmit,
  onCancel,
}: IconFieldInputExampleProps) => {
  const [isOpen, setIsOpen] = useState(true);
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const store = useStore();

  return (
    <FieldInputEventContext.Provider
      value={{
        onSubmit: (args) => {
          onSubmit(args);
          store.set(
            recordStoreFamilySelector.selectorFamily({
              recordId,
              fieldName: fieldDefinition.metadata.fieldName,
            }),
            args.newValue,
          );

          if (args.skipClose !== true) {
            setIsOpen(false);
          }
        },
        onCancel: () => {
          onCancel();
          setIsOpen(false);
        },
      }}
    >
      {isOpen && <IconFieldInput />}
      <div data-testid="persisted-icon">
        <IconFieldDisplay />
      </div>
      <Button>Outside picker</Button>
    </FieldInputEventContext.Provider>
  );
};

const meta: Meta<typeof IconFieldInputExample> = {
  title: 'UI/Data/Field/Input/IconFieldInput',
  component: IconFieldInputExample,
  decorators: [
    getIconFieldDecorator({ name: null, color: null, backgroundColor: null }),
    IconsProviderDecorator,
    FieldInputAnchorDecorator,
  ],
  args: {
    onSubmit: fn(),
    onCancel: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof IconFieldInputExample>;

export const PickColorThenIcon: Story = {
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const popup = await body.findByRole('dialog', { name: 'Icon' });

    await userEvent.click(
      within(popup).getByRole('button', { name: 'Choose icon color' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Blue' }));

    await waitFor(() => {
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        newValue: { name: null, color: 'blue', backgroundColor: null },
        skipClose: true,
      });
    });
    expect(popup).toBeVisible();

    await userEvent.type(
      within(popup).getByRole('searchbox', { name: 'Search icon' }),
      'rocket',
    );
    await userEvent.click(
      await within(popup).findByRole('option', { name: 'Icon Rocket' }),
    );

    await waitFor(() => {
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        newValue: { name: 'IconRocket', color: 'blue', backgroundColor: null },
      });
      expect(body.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      within(canvasElement).getByTestId('persisted-icon').querySelector('svg'),
    ).toBeInTheDocument();
  },
};

export const OutsidePress: Story = {
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);

    await body.findByRole('dialog', { name: 'Icon' });
    await userEvent.click(body.getByRole('button', { name: 'Outside picker' }));

    await waitFor(() => {
      expect(args.onCancel).toHaveBeenCalled();
      expect(body.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(args.onSubmit).not.toHaveBeenCalled();
  },
};
