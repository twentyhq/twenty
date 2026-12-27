import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { CreditOneTimeTopUpModal } from '@/settings/billing/components/internal/CreditOneTimeTopUpModal';
import { BILLING_MODAL_IDS } from '@/settings/billing/constants/BillingModalIds';
import { isDialogOpenedComponentState } from '@/ui/layout/dialog/states/isDialogOpenedComponentState';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { RootDecorator } from '~/testing/decorators/RootDecorator';

const OpenDialogDecorator: Decorator = (Story) => {
  const dialogId = BILLING_MODAL_IDS.creditOneTimeTopUp;

  jotaiStore.set(
    isDialogOpenedComponentState.atomFamily({ instanceId: dialogId }),
    true,
  );
  jotaiStore.set(focusStackState.atom, [
    {
      focusId: dialogId,
      componentInstance: {
        componentType: FocusComponentType.MODAL,
        componentInstanceId: dialogId,
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysWithModifiers: true,
        enableGlobalHotkeysConflictingWithKeyboard: true,
      },
    },
  ]);

  return <Story />;
};

const meta: Meta<typeof CreditOneTimeTopUpModal> = {
  title: 'Modules/Settings/Billing/CreditOneTimeTopUpModal',
  component: CreditOneTimeTopUpModal,
  decorators: [OpenDialogDecorator, RootDecorator, ComponentDecorator],
  parameters: { disableHotkeyInitialization: true },
  args: {
    creditAmount: 25,
    isPaymentActionRequired: false,
    isPurchasing: false,
    onCancel: fn(),
    onCreditAmountChange: fn(),
    onOpenPaymentPage: fn(),
    onPurchase: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof CreditOneTimeTopUpModal>;

const findDialog = ({
  canvasElement,
  name,
}: {
  canvasElement: HTMLElement;
  name: string;
}) => within(canvasElement.ownerDocument.body).findByRole('dialog', { name });

export const Purchase: Story = {
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog({
      canvasElement,
      name: 'Buy one-time credits',
    });
    const canvas = within(dialog);

    await waitFor(() => expect(dialog).toBeVisible());
    await expect(canvas.getByRole('textbox', { name: 'Credits' })).toHaveValue(
      '25',
    );
    await expect(
      canvas.getByText('From 10 to 1,000 credits, $1.20 per credit.'),
    ).toBeVisible();
    await expect(canvas.getByText('$30.00')).toBeVisible();
    await expect(canvas.getByText('before tax')).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'More credits' }));
    await expect(args.onCreditAmountChange).toHaveBeenLastCalledWith(
      26,
      expect.objectContaining({ reason: 'increment-press' }),
    );

    await userEvent.click(
      canvas.getByRole('button', { name: 'Buy 25 credits' }),
    );
    await expect(args.onPurchase).toHaveBeenCalledOnce();
  },
};

export const Purchasing: Story = {
  args: { isPurchasing: true },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog({
      canvasElement,
      name: 'Buy one-time credits',
    });
    const canvas = within(dialog);

    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await expect(
      canvas.getByRole('button', { name: 'Buy 25 credits' }),
    ).toBeDisabled();

    await userEvent.keyboard('{Escape}');
    await expect(dialog).toBeVisible();
    await expect(args.onCancel).not.toHaveBeenCalled();
  },
};

export const PaymentActionRequired: Story = {
  args: { isPaymentActionRequired: true },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog({
      canvasElement,
      name: 'Confirm your payment',
    });
    const canvas = within(dialog);

    await userEvent.click(
      canvas.getByRole('button', { name: 'Confirm payment' }),
    );
    await expect(args.onOpenPaymentPage).toHaveBeenCalledOnce();
    await expect(args.onPurchase).not.toHaveBeenCalled();
  },
};
