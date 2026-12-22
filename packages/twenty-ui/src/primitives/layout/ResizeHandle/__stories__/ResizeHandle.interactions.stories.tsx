import { DirectionProvider } from '@base-ui/react/direction-provider';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import {
  expect,
  fireEvent,
  fn,
  userEvent,
  waitFor,
  within,
} from 'storybook/test';

import { Button } from '@ui/primitives/input/Button/Button';
import { ComponentDecorator } from '@ui/testing';

import { ResizeHandle } from '../ResizeHandle';
import { type ResizeHandleProps } from '../types/ResizeHandleProps';

import { ControlledResizeHandle } from './ControlledResizeHandle';
import { withMockPointerCapture } from './withMockPointerCapture';

const meta = {
  title: 'UI/Layout/ResizeHandle/Interactions',
  component: ResizeHandle,
  decorators: [ComponentDecorator],
  args: { onValueChange: fn(), onValueCommitted: fn(), onResizeEnd: fn() },
} satisfies Meta<typeof ResizeHandle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Keyboard: Story = {
  args: { defaultValue: 100, min: 80, max: 120, step: 15 },
  play: async ({ canvasElement, args }) => {
    const handle = within(canvasElement).getByRole('separator');

    await userEvent.tab();
    await expect(handle).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expect(handle).toHaveAttribute('aria-valuenow', '120');
    await expect(args.onValueChange).toHaveBeenCalledTimes(2);
    await expect(args.onValueCommitted).toHaveBeenCalledTimes(2);
    await expect(args.onValueCommitted).toHaveBeenLastCalledWith(120);
    await expect(args.onValueChange).toHaveBeenNthCalledWith(1, 115);
    await expect(args.onValueChange).toHaveBeenNthCalledWith(2, 120);

    await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    await expect(handle).toHaveAttribute('aria-valuenow', '105');
    await userEvent.keyboard('{Home}');
    await expect(handle).toHaveAttribute('aria-valuenow', '80');
    await userEvent.keyboard('{End}');
    await expect(handle).toHaveAttribute('aria-valuenow', '120');
  },
};

export const ModifiedKeys: Story = {
  args: { onActivate: fn() },
  play: async ({ canvasElement, args }) => {
    const handle = within(canvasElement).getByRole('separator');

    handle.focus();
    await userEvent.keyboard(
      '{Alt>}{ArrowDown}{/Alt}{Control>}{Home}{/Control}{Meta>}{Enter}{/Meta}',
    );
    await expect(handle).toHaveAttribute('aria-valuenow', '150');
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await expect(args.onActivate).not.toHaveBeenCalled();

    await userEvent.keyboard('{ArrowDown}');
    await expect(handle).toHaveAttribute('aria-valuenow', '160');
  },
};

export const PointerPressKeepsFocus: Story = {
  args: { axis: 'x', defaultValue: 150, min: 100, max: 220 },
  render: (args) => (
    <>
      <Button>Notes</Button>
      <ResizeHandle {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const notesButton = canvas.getByRole('button', { name: 'Notes' });
    const handle = canvas.getByRole('separator');
    const pointer = userEvent.setup();
    const handleDocumentMouseDown = fn();
    const ownerDocument = canvasElement.ownerDocument;

    ownerDocument.addEventListener('mousedown', handleDocumentMouseDown, true);
    notesButton.focus();

    try {
      await withMockPointerCapture({
        handle,
        run: async () => {
          await pointer.pointer({
            target: handle,
            keys: '[MouseLeft>]',
            coords: { x: 20 },
          });
          await pointer.pointer({ target: handle, coords: { x: 60 } });
          await pointer.pointer({ target: handle, keys: '[/MouseLeft]' });
        },
      });
      await expect(handle).toHaveAttribute('aria-valuenow', '190');
      await expect(notesButton).toHaveFocus();
      await expect(handleDocumentMouseDown).toHaveBeenCalledTimes(1);

      await userEvent.keyboard('{ArrowRight}');
      await expect(handle).toHaveAttribute('aria-valuenow', '190');
    } finally {
      ownerDocument.removeEventListener(
        'mousedown',
        handleDocumentMouseDown,
        true,
      );
    }
  },
};

export const Controlled: Story = {
  args: { axis: 'x' },
  render: (args) => <ControlledResizeHandle {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole('separator');

    handle.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(210);
    await expect(handle).toHaveAttribute('aria-valuenow', '200');

    await userEvent.click(canvas.getByRole('button', { name: 'Apply size' }));
    await expect(handle).toHaveAttribute('aria-valuenow', '300');
    handle.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(args.onValueChange).toHaveBeenLastCalledWith(290);
    await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  },
};

export const PointerDrag: Story = {
  args: { axis: 'x', defaultValue: 150, min: 100, max: 220 },
  play: async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole('separator');
    const pointer = userEvent.setup();

    await withMockPointerCapture({
      handle,
      run: async () => {
        await pointer.pointer({
          target: handle.firstElementChild!,
          keys: '[MouseLeft>]',
          coords: { x: 20, y: 0 },
        });
        await pointer.pointer({ target: handle, coords: { x: 60, y: 900 } });
        await expect(handle.setPointerCapture).toHaveBeenCalledWith(1);
        await expect(handle).not.toHaveFocus();
        await expect(handle).toHaveAttribute('aria-valuenow', '190');

        await fireEvent.pointerMove(handle, { pointerId: 2, clientX: 100 });
        await expect(handle).toHaveAttribute('aria-valuenow', '190');
        await pointer.pointer({ target: handle, coords: { x: 500, y: 900 } });
        await expect(handle).toHaveAttribute('aria-valuenow', '220');
        await pointer.pointer({ target: handle, coords: { x: -500, y: 900 } });
        await expect(handle).toHaveAttribute('aria-valuenow', '100');
        await pointer.pointer({ target: handle, keys: '[/MouseLeft]' });
      },
    });
  },
};

export const Reset: Story = {
  args: { axis: 'x', defaultValue: 150, min: 100, max: 220, onReset: fn() },
  play: async ({ canvasElement, args }) => {
    const handle = within(canvasElement).getByRole('separator');
    const pointer = userEvent.setup();

    await expect(handle).toHaveAttribute(
      'aria-keyshortcuts',
      'Delete Backspace',
    );

    await withMockPointerCapture({
      handle,
      run: async () => {
        await pointer.pointer([
          { target: handle, keys: '[MouseLeft>]', coords: { x: 20 } },
          { target: handle, coords: { x: 60 } },
          { target: handle, keys: '[/MouseLeft]' },
        ]);
        await expect(handle).toHaveAttribute('aria-valuenow', '190');
        await pointer.dblClick(handle);
      },
    });
    await expect(args.onReset).toHaveBeenCalledTimes(1);
    await expect(handle).toHaveAttribute('aria-valuenow', '150');

    handle.focus();
    await userEvent.keyboard('{ArrowRight}{Delete}');
    await expect(args.onReset).toHaveBeenCalledTimes(2);
    await expect(handle).toHaveAttribute('aria-valuenow', '150');
    await userEvent.keyboard('{ArrowRight}{Backspace}');
    await expect(args.onReset).toHaveBeenCalledTimes(3);
    await expect(handle).toHaveAttribute('aria-valuenow', '150');
  },
};

export const DragEndingInDoubleClick: Story = {
  args: {
    axis: 'x',
    defaultValue: 150,
    min: 100,
    max: 220,
    onReset: fn(),
    onDoubleClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const handle = within(canvasElement).getByRole('separator');
    const pointer = userEvent.setup();

    await withMockPointerCapture({
      handle,
      run: async () => {
        await pointer.pointer([
          { target: handle, keys: '[MouseLeft]', coords: { x: 20 } },
          { target: handle, keys: '[MouseLeft>]', coords: { x: 20 } },
          { target: handle, coords: { x: 60 } },
          { target: handle, keys: '[/MouseLeft]' },
        ]);
      },
    });
    await expect(args.onDoubleClick).toHaveBeenCalledTimes(1);
    await expect(args.onReset).not.toHaveBeenCalled();
    await expect(handle).toHaveAttribute('aria-valuenow', '190');
  },
};

export const GapGripOnHover: Story = {
  args: { axis: 'x', placement: 'gap', style: { height: 100 } },
  render: (args) => (
    <div style={{ display: 'flex', gap: 40 }}>
      <ResizeHandle {...args} aria-label="Without grip" />
      <ResizeHandle {...args} aria-label="With grip" showGripOnHover />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { userEvent: trustedUserEvent } = await import('vitest/browser');
    const canvas = within(canvasElement);
    const handle = canvas.getByRole('separator', { name: 'With grip' });
    const grip = handle.firstElementChild!;
    const handleBounds = handle.getBoundingClientRect();
    const gripBounds = grip.getBoundingClientRect();

    await expect(
      canvas.getByRole('separator', { name: 'Without grip' }),
    ).toBeEmptyDOMElement();
    await expect(gripBounds.width).toBe(3);
    await expect(gripBounds.left + gripBounds.width / 2).toBe(
      handleBounds.left + handleBounds.width / 2,
    );

    await trustedUserEvent.unhover(handle);
    await waitFor(() => expect(grip).toHaveStyle({ opacity: '0' }));
    await trustedUserEvent.hover(handle);
    await waitFor(() => expect(grip).toHaveStyle({ opacity: '1' }));
    await trustedUserEvent.unhover(handle);
    await waitFor(() => expect(grip).toHaveStyle({ opacity: '0' }));
  },
};

const playPointerEnd = async ({
  canvasElement,
  args,
  eventName,
}: {
  canvasElement: HTMLElement;
  args: ResizeHandleProps;
  eventName: 'pointerUp' | 'pointerCancel' | 'lostPointerCapture';
}) => {
  const handle = within(canvasElement).getByRole('separator');
  const pointer = userEvent.setup();
  const finalValue = eventName === 'pointerUp' ? 200 : 150;

  await withMockPointerCapture({
    handle,
    run: async () => {
      await pointer.pointer({
        target: handle,
        keys: '[MouseLeft>]',
        coords: { y: 10 },
      });
      await pointer.pointer({ target: handle, coords: { y: 60 } });
      await fireEvent[eventName](handle, { pointerId: 1, clientY: 60 });
      await pointer.pointer({ target: handle, coords: { y: 100 } });
      await expect(handle).toHaveAttribute('aria-valuenow', `${finalValue}`);
      await expect(handle.releasePointerCapture).toHaveBeenCalledWith(1);
      await expect(args.onValueCommitted).toHaveBeenCalledTimes(
        eventName === 'pointerUp' ? 1 : 0,
      );
      await expect(args.onResizeEnd).toHaveBeenCalledTimes(1);
      await expect(args.onResizeEnd).toHaveBeenCalledWith({
        cancelled: eventName !== 'pointerUp',
        value: finalValue,
      });

      await pointer.pointer({ target: handle, keys: '[/MouseLeft]' });
      await pointer.pointer({
        target: handle,
        keys: '[MouseLeft>]',
        coords: { y: 60 },
      });
      await pointer.pointer({ target: handle, coords: { y: 70 } });
      await expect(handle).toHaveAttribute(
        'aria-valuenow',
        `${finalValue + 10}`,
      );
      await pointer.pointer({ target: handle, keys: '[/MouseLeft]' });
    },
  });
};

export const PointerRelease: Story = {
  play: ({ canvasElement, args }) =>
    playPointerEnd({ canvasElement, args, eventName: 'pointerUp' }),
};

export const PointerCancel: Story = {
  play: ({ canvasElement, args }) =>
    playPointerEnd({ canvasElement, args, eventName: 'pointerCancel' }),
};

export const LostPointerCapture: Story = {
  play: ({ canvasElement, args }) =>
    playPointerEnd({ canvasElement, args, eventName: 'lostPointerCapture' }),
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const handle = within(canvasElement).getByRole('separator');

    await expect(handle).toHaveAttribute('aria-disabled', 'true');
    await expect(handle).toHaveAttribute('tabindex', '-1');
    await userEvent.tab();
    await expect(handle).not.toHaveFocus();
    await userEvent.click(handle);
    handle.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(handle).toHaveAttribute('aria-valuenow', '150');
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
};

export const SecondaryButton: Story = {
  play: async ({ canvasElement, args }) => {
    const handle = within(canvasElement).getByRole('separator');
    const pointer = userEvent.setup();

    await pointer.pointer({ target: handle, keys: '[MouseRight>]' });
    await pointer.pointer({ target: handle, coords: { y: 100 } });
    await pointer.pointer({ target: handle, keys: '[/MouseRight]' });
    await expect(handle).toHaveAttribute('aria-valuenow', '150');
    await expect(args.onValueChange).not.toHaveBeenCalled();
  },
};

export const PreventedEvents: Story = {
  args: {
    onPointerDown: (event) => event.preventDefault(),
    onKeyDown: (event) => event.preventDefault(),
  },
  render: (args) => (
    <>
      <ResizeHandle {...args} aria-label="Prevented resize" />
      <ResizeHandle
        {...args}
        aria-label="Cancelled drag"
        onPointerDown={undefined}
        onKeyDown={undefined}
        onPointerMove={(event) => {
          if (event.clientY >= 100) {
            event.preventDefault();
          }
        }}
        onPointerUp={(event) => event.preventDefault()}
      />
    </>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole('separator', { name: 'Prevented resize' });
    const cancelledHandle = canvas.getByRole('separator', {
      name: 'Cancelled drag',
    });
    const pointer = userEvent.setup();

    await pointer.pointer({ target: handle, keys: '[MouseLeft>]' });
    await pointer.pointer({ target: handle, coords: { y: 100 } });
    await pointer.pointer({ target: handle, keys: '[/MouseLeft]' });
    handle.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(handle).toHaveAttribute('aria-valuenow', '150');
    await expect(args.onValueChange).not.toHaveBeenCalled();

    await withMockPointerCapture({
      handle: cancelledHandle,
      run: async () => {
        await pointer.pointer({
          target: cancelledHandle,
          keys: '[MouseLeft>]',
          coords: { y: 10 },
        });
        await pointer.pointer({ target: cancelledHandle, coords: { y: 60 } });
        await expect(cancelledHandle).toHaveAttribute('aria-valuenow', '200');
        await pointer.pointer({ target: cancelledHandle, coords: { y: 100 } });
        await expect(cancelledHandle).toHaveAttribute('aria-valuenow', '200');
        await expect(args.onValueChange).toHaveBeenCalledTimes(1);
        await pointer.pointer({
          target: cancelledHandle,
          keys: '[/MouseLeft]',
        });
        await expect(cancelledHandle).toHaveAttribute('aria-valuenow', '150');
        await expect(args.onValueChange).toHaveBeenLastCalledWith(150);
        await expect(args.onValueCommitted).not.toHaveBeenCalled();
        await expect(args.onResizeEnd).toHaveBeenCalledWith({
          cancelled: true,
          value: 150,
        });
        await expect(
          cancelledHandle.releasePointerCapture,
        ).toHaveBeenCalledWith(1);
      },
    });

    cancelledHandle.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(cancelledHandle).toHaveAttribute('aria-valuenow', '160');
    await expect(args.onValueCommitted).toHaveBeenCalledWith(160);
  },
};

export const RightToLeftHorizontal: Story = {
  args: { axis: 'x', defaultValue: 100, min: 80, max: 120, step: 15 },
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
    const handle = within(canvasElement).getByRole('separator');

    handle.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(handle).toHaveAttribute('aria-valuenow', '115');
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await expect(handle).toHaveAttribute('aria-valuenow', '100');
    await userEvent.keyboard('{Home}{ArrowRight}');
    await expect(handle).toHaveAttribute('aria-valuenow', '80');
    await userEvent.keyboard('{End}{ArrowLeft}');
    await expect(handle).toHaveAttribute('aria-valuenow', '120');

    const pointer = userEvent.setup();
    await withMockPointerCapture({
      handle,
      run: async () => {
        await pointer.pointer({
          target: handle,
          keys: '[MouseLeft>]',
          coords: { x: 100 },
        });
        await pointer.pointer({ target: handle, coords: { x: 120 } });
        await expect(handle).toHaveAttribute('aria-valuenow', '100');
        await pointer.pointer({ target: handle, coords: { x: 200 } });
        await expect(handle).toHaveAttribute('aria-valuenow', '80');
        await pointer.pointer({ target: handle, coords: { x: 0 } });
        await expect(handle).toHaveAttribute('aria-valuenow', '120');
        await pointer.pointer({ target: handle, keys: '[/MouseLeft]' });
      },
    });
  },
};

export const RightToLeftVertical: Story = {
  ...Keyboard,
  decorators: RightToLeftHorizontal.decorators,
};
