import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { SettingsFormAiPanel } from '@/settings-form-ai/components/SettingsFormAiPanel';
import { SettingsFormAiComponentInstanceContext } from '@/settings-form-ai/contexts/SettingsFormAiComponentInstanceContext';
import {
  RunSettingsFormAiDocument,
  SettingsFormAiFormType,
  StopGenerateDocument,
} from '~/generated-metadata/graphql';

const mockMutate = jest.fn();
const mockApolloClient = { mutate: mockMutate };

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => mockApolloClient,
}));

jest.mock('@/ai-chat/message-content/components/LazyMarkdownRenderer', () => ({
  LazyMarkdownRenderer: ({ text }: { text: string }) => <p>{text}</p>,
}));

const renderPanel = () =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={createStore()}>
        <ToastProvider>
          <SettingsFormAiComponentInstanceContext.Provider
            value={{ instanceId: 'settings-form-ai' }}
          >
            <SettingsFormAiPanel
              integration={{
                formType: SettingsFormAiFormType.VALIDATION_RULE,
                examplePrompt: 'Every company needs a name',
                editableFields: [],
                values: {},
                validationErrors: [],
                context: {},
                onUpdate: () => ({ appliedFieldNames: [] }),
              }}
            />
          </SettingsFormAiComponentInstanceContext.Provider>
        </ToastProvider>
      </Provider>
    </I18nProvider>,
  );

const startRun = () => {
  const settlers: {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
  } = { resolve: () => {}, reject: () => {} };
  const promise = new Promise((resolve, reject) => {
    settlers.resolve = resolve;
    settlers.reject = reject;
  });

  mockMutate.mockImplementation(({ mutation }) =>
    mutation === RunSettingsFormAiDocument ? promise : Promise.resolve({}),
  );

  return {
    answer: (text: string) =>
      act(async () =>
        settlers.resolve({
          data: {
            runSettingsFormAi: {
              success: true,
              text,
              error: null,
              formUpdate: {},
            },
          },
        }),
      ),
    fail: () => act(async () => settlers.reject(new Error('Network down'))),
  };
};

const getField = () =>
  screen.getByRole('textbox', { name: 'Ask AI to fill this form' });

const sendPrompt = async () => {
  const user = userEvent.setup();

  await user.click(getField());
  await user.keyboard('Require an amount{Enter}');
  await screen.findByRole('button', { name: 'Stop response' });

  return user;
};

describe('SettingsFormAiPanel', () => {
  beforeEach(() => {
    mockMutate.mockReset();
  });

  it('should clear the request once it is answered', async () => {
    const run = startRun();

    renderPanel();
    await sendPrompt();
    await run.answer('Done.');

    expect(getField()).toHaveValue('');
  });

  it('should keep the request when it fails', async () => {
    const run = startRun();

    renderPanel();
    await sendPrompt();
    await run.fail();

    expect(getField()).toHaveValue('Require an amount');
  });

  it('should keep the request and say so when the answer is empty', async () => {
    const run = startRun();

    renderPanel();
    await sendPrompt();
    await run.answer('');

    expect(getField()).toHaveValue('Require an amount');
    expect(
      await screen.findByText('The assistant could not answer.'),
    ).toBeInTheDocument();
  });

  it('should keep the request when the person stops it', async () => {
    startRun();
    renderPanel();

    const user = await sendPrompt();

    await user.click(screen.getByRole('button', { name: 'Stop response' }));

    expect(getField()).toHaveValue('Require an amount');
  });

  it('should stop the running request when the person leaves the form', async () => {
    startRun();

    const { unmount } = renderPanel();

    await sendPrompt();
    unmount();

    await waitFor(() =>
      expect(mockMutate).toHaveBeenCalledWith(
        expect.objectContaining({ mutation: StopGenerateDocument }),
      ),
    );
  });
});
