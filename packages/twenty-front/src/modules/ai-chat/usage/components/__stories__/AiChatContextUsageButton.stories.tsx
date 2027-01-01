import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { MockedProvider } from '@apollo/client/testing/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { createStore, Provider } from 'jotai';
import { type ReactNode, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { AiChatComposerActionsRowContext } from '@/ai-chat/contexts/AiChatComposerActionsRowContext';
import { AiChatContextUsageButton } from '@/ai-chat/usage/components/AiChatContextUsageButton';
import { AiChatContextUsageDetails } from '@/ai-chat/usage/components/AiChatContextUsageDetails';
import {
  aiChatThreadUsageFamilyState,
  type AiChatUsageState,
} from '@/ai-chat/usage/states/aiChatThreadUsageFamilyState';
import { type AiChatUserCreditsUsage } from '@/ai-chat/usage/types/AiChatUserCreditsUsage';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import {
  GetAiChatUsageDocument,
  UserCreditsFallback,
} from '~/generated-metadata/graphql';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const USAGE: AiChatUsageState = {
  conversationSize: 200000,
  contextWindowTokens: 1000000,
  inputTokens: 200000,
  outputTokens: 40000,
  cachedInputTokens: 75000,
  inputCredits: 80,
  outputCredits: 20,
  lastMessage: {
    inputTokens: 100000,
    outputTokens: 20000,
    cachedInputTokens: 50000,
    inputCredits: 40,
    outputCredits: 10,
  },
};

const UsageStory = ({
  usage = null,
  limit = 1000,
  consumed = 800,
  kind = 'workspaceAllowance',
  error = false,
  loading = false,
  userCreditsUsage = null,
  userCreditsFallback = UserCreditsFallback.WORKSPACE_CREDITS,
  children,
}: {
  usage?: AiChatUsageState | null;
  limit?: number | null;
  consumed?: number | null;
  kind?: string;
  error?: boolean;
  loading?: boolean;
  userCreditsUsage?: AiChatUserCreditsUsage | null;
  userCreditsFallback?: UserCreditsFallback;
  children?: ReactNode;
}) => {
  const [store] = useState(() => {
    const storyStore = createStore();
    storyStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      billingCustomer: { id: 'billing-customer', userCreditsFallback },
    });
    storyStore.set(
      aiChatThreadUsageFamilyState.atomFamily({
        threadId: 'story-thread',
      }),
      usage,
    );
    return storyStore;
  });
  return (
    <Provider store={store}>
      <AiChatTestInstance threadId="story-thread">
        <MockedProvider
          mocks={[
            {
              request: { query: GetAiChatUsageDocument },
              maxUsageCount: Infinity,
              delay: loading ? Infinity : 0,
              ...(error
                ? { error: new Error('Usage unavailable') }
                : {
                    result: {
                      data: {
                        aiChatUsage:
                          limit === null
                            ? null
                            : {
                                limitValue: limit,
                                consumedValue: consumed,
                                periodEnd: null,
                                kind,
                              },
                        aiChatUserCreditsUsage: userCreditsUsage && {
                          __typename: 'AiChatUserCreditsUsage',
                          ...userCreditsUsage,
                        },
                      },
                    },
                  }),
            },
          ]}
        >
          {children ?? <AiChatContextUsageButton />}
        </MockedProvider>
      </AiChatTestInstance>
    </Provider>
  );
};

const ComposerRow = () => {
  const [row, setRow] = useState<HTMLDivElement | null>(null);

  return (
    <div
      ref={setRow}
      data-testid="composer-row"
      style={{ marginLeft: 40, marginTop: 400, width: 300 }}
    >
      <AiChatComposerActionsRowContext.Provider value={row}>
        <AiChatContextUsageButton />
      </AiChatComposerActionsRowContext.Provider>
    </div>
  );
};

const meta = {
  title: 'Modules/AI/AiChatContextUsageButton',
  component: AiChatContextUsageButton,
  decorators: [ComponentDecorator],
  parameters: { container: { width: 400, height: 650 } },
} satisfies Meta<typeof AiChatContextUsageButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NewChat: Story = {
  render: () => <UsageStory />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: /^Context and usage/ });
    await expect(trigger).toHaveAccessibleName(
      'Context and usage, context window unavailable',
    );
    await userEvent.click(trigger);
    await waitFor(() => expect(page.getByText('80%')).toBeVisible());
    await expect(
      page.queryByRole('button', { name: /^More/ }),
    ).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(page.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  },
};
export const Expanded: Story = {
  render: () => <UsageStory usage={USAGE} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: /^Context and usage/ });
    await expect(trigger).toHaveAccessibleName(
      'Context and usage, 20% of context window used',
    );
    await userEvent.tab();
    await waitFor(() => expect(page.getByRole('dialog')).toBeVisible());
    await expect(
      page.getByRole('progressbar', { name: 'Context window' }),
    ).toHaveAttribute('aria-valuetext', '20% used, 200k of 1M tokens');
    await userEvent.click(page.getByRole('button', { name: /^More/ }));
    await expect(page.getByText('Last message')).toBeVisible();
    await expect(page.getByText('Conversation')).toBeVisible();
    await expect(page.getAllByText('Cached input')).toHaveLength(2);
    await expect(page.getByText('50k')).toBeVisible();
    await expect(page.getByText('75k')).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: /^Less/ }));
    await expect(page.queryByText('Last message')).not.toBeInTheDocument();
    await userEvent.click(trigger);
  },
};
export const ReopenedConversation: Story = {
  render: () => <UsageStory usage={{ ...USAGE, lastMessage: null }} />,
};
const USER_CREDITS_PERIOD_END = new Date(
  Date.now() + 3 * 86400000,
).toISOString();

export const WithUserCredits: Story = {
  render: () => (
    <UsageStory
      userCreditsUsage={{
        limitValue: 4160000,
        consumedValue: 1160000,
        periodEnd: USER_CREDITS_PERIOD_END,
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole('button', { name: /^Context and usage/ }),
    );
    await waitFor(() => expect(page.getByText('Personal usage')).toBeVisible());
    await expect(
      page.getByRole('progressbar', { name: 'Personal usage' }),
    ).toHaveAttribute('aria-valuetext', 'Reset in 3 days (28%)');
    await expect(page.queryByText('Usage')).not.toBeInTheDocument();
    await userEvent.hover(page.getByText('Personal usage'));
    await waitFor(() =>
      expect(
        page.getByText(
          'Your own AI usage, separate from the workspace credits',
        ),
      ).toBeVisible(),
    );
  },
};
export const WithUserCreditsAndLimit: Story = {
  render: () => (
    <UsageStory
      kind="limit"
      userCreditsUsage={{
        limitValue: 4160000,
        consumedValue: 1160000,
        periodEnd: USER_CREDITS_PERIOD_END,
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole('button', { name: /^Context and usage/ }),
    );
    await waitFor(() => expect(page.getByText('Personal usage')).toBeVisible());
    await expect(page.getByText('Usage')).toBeVisible();
  },
};
export const UserCreditsSpentWithFallback: Story = {
  render: () => (
    <UsageStory
      userCreditsUsage={{
        limitValue: 4160000,
        consumedValue: 4160000,
        periodEnd: USER_CREDITS_PERIOD_END,
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole('button', { name: /^Context and usage/ }),
    );
    await waitFor(() =>
      expect(page.getByRole('progressbar', { name: 'Usage' })).toHaveAttribute(
        'aria-valuetext',
        '80%',
      ),
    );
    await expect(page.queryByText('Personal usage')).not.toBeInTheDocument();
  },
};
export const UserCreditsSpentWithoutFallback: Story = {
  render: () => (
    <UsageStory
      userCreditsUsage={{
        limitValue: 4160000,
        consumedValue: 4160000,
        periodEnd: USER_CREDITS_PERIOD_END,
      }}
      userCreditsFallback={UserCreditsFallback.STOP}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole('button', { name: /^Context and usage/ }),
    );
    await waitFor(() =>
      expect(
        page.getByRole('progressbar', { name: 'Personal usage' }),
      ).toHaveAttribute('aria-valuetext', 'Reset in 3 days (100%)'),
    );
    await expect(page.queryByText('Usage')).not.toBeInTheDocument();
  },
};
export const NoLimit: Story = { render: () => <UsageStory limit={null} /> };
export const UnknownConsumption: Story = {
  render: () => <UsageStory consumed={null} />,
};
export const Exhausted: Story = {
  render: () => <UsageStory limit={0} consumed={0} />,
};
export const Unavailable: Story = { render: () => <UsageStory error /> };
export const Loading: Story = { render: () => <UsageStory loading /> };
export const Details: Story = {
  render: () => (
    <UsageStory usage={USAGE}>
      <AiChatContextUsageDetails />
    </UsageStory>
  ),
};

export const InterfaceScale: Story = {
  render: () => (
    <UsageStory usage={USAGE}>
      <ComposerRow />
    </UsageStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const rootStyle = canvasElement.ownerDocument.documentElement.style;
    const previousZoom = rootStyle.getPropertyValue('zoom');
    const previousScale = rootStyle.getPropertyValue('--t-zoom');
    const trigger = canvas.getByRole('button', { name: /^Context and usage/ });

    try {
      for (const scale of [0.9, 1, 1.25]) {
        rootStyle.setProperty('--t-zoom', String(scale));
        rootStyle.setProperty('zoom', 'var(--t-zoom)');

        await userEvent.click(trigger);
        const card = await page.findByRole('dialog');

        await waitFor(() => {
          const triggerBounds = trigger.getBoundingClientRect();
          const cardBounds = card.getBoundingClientRect();
          const rowBounds = canvas
            .getByTestId('composer-row')
            .getBoundingClientRect();

          expect(Math.abs(cardBounds.left - triggerBounds.left)).toBeLessThan(
            1,
          );
          expect(
            Math.abs(cardBounds.bottom - (triggerBounds.top - 8)),
          ).toBeLessThan(1);
          expect(Math.abs(cardBounds.width - rowBounds.width)).toBeLessThan(1);
        });

        await userEvent.keyboard('{Escape}');
        await waitFor(() =>
          expect(page.queryByRole('dialog')).not.toBeInTheDocument(),
        );
      }
    } finally {
      rootStyle.setProperty('zoom', previousZoom);
      rootStyle.setProperty('--t-zoom', previousScale);
    }
  },
};
