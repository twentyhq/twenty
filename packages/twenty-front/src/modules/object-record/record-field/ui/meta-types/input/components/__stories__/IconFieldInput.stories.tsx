import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useStore } from 'jotai';
import { graphql, http, HttpResponse } from 'msw';
import { useContext, useState } from 'react';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { isDefined } from 'twenty-shared/utils';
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
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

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

          if (!args.skipClose) {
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
  args: {
    onSubmit: fn(),
    onCancel: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof IconFieldInputExample>;

const SHARED_DECORATORS = [
  IconsProviderDecorator,
  ToastDecorator,
  FieldInputAnchorDecorator,
];

export const PickColorsThenIcon: Story = {
  decorators: [getIconFieldDecorator({}), ...SHARED_DECORATORS],
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const popup = await body.findByRole('dialog', { name: 'Avatar' });

    await userEvent.click(
      within(popup).getByRole('button', { name: 'Icon color' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Blue' }));

    await userEvent.click(
      within(popup).getByRole('button', { name: 'Background color' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Sky' }));

    expect(args.onSubmit).not.toHaveBeenCalled();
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
        newValue: {
          iconName: 'IconRocket',
          iconColor: 'blue',
          emoji: null,
          backgroundColor: 'sky',
          files: null,
        },
      });
      expect(body.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      within(canvasElement).getByTestId('persisted-icon').querySelector('svg'),
    ).toBeInTheDocument();
  },
};

export const ReplaceIconWithEmoji: Story = {
  decorators: [
    getIconFieldDecorator({ iconName: 'IconRocket', iconColor: 'blue' }),
    ...SHARED_DECORATORS,
  ],
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const popup = await body.findByRole('dialog', { name: 'Avatar' });

    await userEvent.click(within(popup).getByRole('radio', { name: 'Emoji' }));

    expect(
      within(popup).queryByRole('button', { name: 'Icon color' }),
    ).not.toBeInTheDocument();

    await userEvent.type(
      within(popup).getByRole('searchbox', { name: 'Search emojis' }),
      'rocket',
    );
    await userEvent.click(
      await within(popup).findByRole('gridcell', { name: 'Rocket' }),
    );

    await waitFor(() => {
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        newValue: {
          iconName: null,
          iconColor: 'blue',
          emoji: '🚀',
          backgroundColor: null,
          files: null,
        },
      });
      expect(body.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      within(canvasElement).getByTestId('persisted-icon'),
    ).toHaveTextContent('🚀');
  },
};

export const UploadImage: Story = {
  decorators: [
    getIconFieldDecorator({ emoji: '👍', backgroundColor: 'green' }),
    ...SHARED_DECORATORS,
  ],
  beforeEach: () => {
    // A headless browser cancels the native file chooser, losing the upload
    const openNativeFileChooser = spyOn(
      HTMLInputElement.prototype,
      'click',
    ).mockImplementation(() => undefined);

    return () => openNativeFileChooser.mockRestore();
  },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('CreateFileUpload', () =>
          HttpResponse.json({
            data: {
              createFileUpload: {
                __typename: 'FileUploadTarget',
                fileId: 'uploaded-file-id',
                uploadUrl: 'https://upload.example.com/uploaded-file-id',
                contentType: 'image/png',
              },
            },
          }),
        ),
        http.put(
          'https://upload.example.com/uploaded-file-id',
          () => new HttpResponse(null, { status: 200 }),
        ),
        graphql.mutation('CompleteFileUpload', () =>
          HttpResponse.json({
            data: {
              completeFileUpload: {
                __typename: 'FileWithSignedUrl',
                id: 'uploaded-file-id',
                path: 'files/logo.png',
                size: 4,
                createdAt: '2026-12-22T00:00:00.000Z',
                url: 'https://example.com/logo.png',
              },
            },
          }),
        ),
      ],
    },
  },
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const popup = await body.findByRole('dialog', { name: 'Avatar' });

    await userEvent.click(within(popup).getByRole('radio', { name: 'Image' }));

    expect(
      within(popup).queryByRole('button', { name: 'Background color' }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      within(popup).getByRole('button', { name: 'Upload image' }),
    );

    const fileInput =
      canvasElement.ownerDocument.querySelector<HTMLInputElement>(
        'input[type="file"]',
      );

    if (!isDefined(fileInput)) {
      throw new Error('The file input is missing');
    }

    expect(fileInput).toHaveAttribute(
      'accept',
      expect.stringContaining('image/png'),
    );

    await userEvent.upload(
      fileInput,
      new File(['logo'], 'logo.png', { type: 'image/png' }),
    );

    await waitFor(() => {
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        newValue: {
          iconName: null,
          iconColor: null,
          emoji: null,
          backgroundColor: 'green',
          files: [{ fileId: 'uploaded-file-id', label: 'logo.png' }],
        },
      });
      expect(body.queryByRole('dialog')).not.toBeInTheDocument();
    });
  },
};

export const Remove: Story = {
  decorators: [
    getIconFieldDecorator({ iconName: 'IconRocket', iconColor: 'blue' }),
    ...SHARED_DECORATORS,
  ],
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const popup = await body.findByRole('dialog', { name: 'Avatar' });

    await userEvent.click(
      within(popup).getByRole('button', { name: 'Remove' }),
    );

    await waitFor(() => {
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        newValue: {
          iconName: null,
          iconColor: 'blue',
          emoji: null,
          backgroundColor: null,
          files: null,
        },
      });
      expect(body.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      within(canvasElement).getByTestId('persisted-icon').querySelector('svg'),
    ).not.toBeInTheDocument();
  },
};

export const OutsidePress: Story = {
  decorators: [getIconFieldDecorator({}), ...SHARED_DECORATORS],
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);

    await body.findByRole('dialog', { name: 'Avatar' });
    await userEvent.click(body.getByRole('button', { name: 'Outside picker' }));

    await waitFor(() => {
      expect(args.onCancel).toHaveBeenCalled();
      expect(body.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(args.onSubmit).not.toHaveBeenCalled();
  },
};
