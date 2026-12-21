import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { useSettingsFormAi } from '@/settings-form-ai/hooks/useSettingsFormAi';
import { SettingsFormAiComponentInstanceContext } from '@/settings-form-ai/contexts/SettingsFormAiComponentInstanceContext';
import { settingsFormAiIntegrationComponentState } from '@/settings-form-ai/states/settingsFormAiIntegrationComponentState';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

const mockMutate = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useApolloClient: () => ({ mutate: mockMutate }),
}));

const buildDeferred = <TValue,>() => {
  const settlers: {
    resolve: (value: TValue) => void;
    reject: (error: unknown) => void;
  } = { resolve: () => {}, reject: () => {} };
  const promise = new Promise<TValue>((resolve, reject) => {
    settlers.resolve = resolve;
    settlers.reject = reject;
  });

  return { promise, resolve: settlers.resolve, reject: settlers.reject };
};

const buildIntegration = ({
  values,
  onUpdate = jest.fn(),
}: {
  values: { expression: string; message: string };
  onUpdate?: jest.Mock;
}) =>
  buildSettingsFormAiIntegration<{
    values: { expression: string; message: string };
  }>({
    definition: {
      expression: {
        label: { id: 'condition', message: 'Condition' },
        ai: { type: 'TEXT', isNullable: false },
      },
      message: {
        label: { id: 'message', message: 'Message' },
        ai: { type: 'TEXT', isNullable: false },
      },
    },
    form: { values },
    formType: SettingsFormAiFormType.VALIDATION_RULE,
    examplePrompt: 'Every company needs a name',
    validationErrors: [],
    context: {},
    onUpdate,
  });

const renderSettingsFormAi = ({
  integration,
  instanceId = 'settings-form-ai',
  store = createStore(),
}: {
  integration: SettingsFormAiIntegration;
  instanceId?: string;
  store?: ReturnType<typeof createStore>;
}) => {
  const integrationAtom = settingsFormAiIntegrationComponentState.atomFamily({
    instanceId,
  });

  store.set(integrationAtom, integration);

  const { result } = renderHook(
    () => useSettingsFormAi({ onAnswered: jest.fn() }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Provider store={store}>
          <ToastProvider>
            <SettingsFormAiComponentInstanceContext.Provider
              value={{ instanceId }}
            >
              {children}
            </SettingsFormAiComponentInstanceContext.Provider>
          </ToastProvider>
        </Provider>
      ),
    },
  );

  return {
    result,
    editForm: (nextIntegration: SettingsFormAiIntegration) =>
      store.set(integrationAtom, nextIntegration),
  };
};

const startRun = () => {
  const runResult = buildDeferred<{
    data: {
      runSettingsFormAi: {
        success: boolean;
        text: string;
        error: string | null;
        formUpdate: Record<string, string | null>;
      };
    };
  }>();

  mockMutate.mockImplementation(({ variables }) =>
    'formType' in variables.input ? runResult.promise : Promise.resolve({}),
  );

  return {
    finish: ({
      text,
      formUpdate = {},
    }: {
      text: string;
      formUpdate?: Record<string, string | null>;
    }) =>
      act(async () => {
        runResult.resolve({
          data: {
            runSettingsFormAi: { success: true, text, error: null, formUpdate },
          },
        });
      }),
    fail: (error: unknown) =>
      act(async () => {
        runResult.reject(error);
      }),
  };
};

const sendMessage = ({
  result,
  text,
}: {
  result: {
    current: Pick<ReturnType<typeof useSettingsFormAi>, 'sendMessage'>;
  };
  text: string;
}) =>
  act(async () => {
    void result.current.sendMessage(text);
  });

const findStopCall = () =>
  mockMutate.mock.calls.find(
    ([{ variables }]) => !('formType' in variables.input),
  );

describe('useSettingsFormAi', () => {
  beforeEach(() => {
    mockMutate.mockReset();
  });

  it('should apply the returned update to a field the person did not edit', async () => {
    const onUpdate = jest.fn();
    const run = startRun();
    const { result } = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'a', message: 'm' },
        onUpdate,
      }),
    });

    await sendMessage({ result, text: 'Require an amount' });
    await run.finish({
      text: 'Done.',
      formUpdate: { expression: 'isDefined(amount)' },
    });

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({ expression: 'isDefined(amount)' });
    expect(result.current.reply).toMatchObject({
      text: 'Done.',
      fieldUpdates: [{ fieldName: 'expression', status: 'APPLIED' }],
    });
    expect(result.current.isRunning).toBe(false);
  });

  it('should keep a field the person edited while the assistant worked', async () => {
    const onUpdate = jest.fn();
    const run = startRun();
    const { result, editForm } = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'a', message: 'm' },
        onUpdate,
      }),
    });

    await sendMessage({ result, text: 'Require an amount' });
    editForm(
      buildIntegration({
        values: { expression: 'typed', message: 'm' },
        onUpdate,
      }),
    );
    await run.finish({
      text: 'Done.',
      formUpdate: { expression: 'isDefined(amount)' },
    });

    expect(onUpdate).not.toHaveBeenCalled();
    expect(result.current.reply).toMatchObject({
      fieldUpdates: [
        { fieldName: 'expression', status: 'REJECTED_EDITED_BY_USER' },
      ],
    });
  });

  it('should drop the result of a stopped run', async () => {
    const onUpdate = jest.fn();
    const run = startRun();
    const { result } = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'a', message: 'm' },
        onUpdate,
      }),
    });

    await sendMessage({ result, text: 'Require an amount' });
    act(() => result.current.stop());
    await run.finish({
      text: 'Done.',
      formUpdate: { expression: 'isDefined(amount)' },
    });

    expect(findStopCall()).toBeDefined();
    expect(onUpdate).not.toHaveBeenCalled();
    expect(result.current.isRunning).toBe(false);
    expect(result.current.reply).toMatchObject({ isStopped: true });
  });

  it('should ask Apollo not to resend a run the server already registered', async () => {
    startRun();
    const { result } = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'a', message: 'm' },
      }),
    });

    await sendMessage({ result, text: 'Require an amount' });

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ context: { skipRetry: true } }),
    );
  });

  it('should show the error of a failed run and free the input', async () => {
    const run = startRun();
    const { result } = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'a', message: 'm' },
      }),
    });

    await sendMessage({ result, text: 'Require an amount' });
    await run.fail(new Error('Network down'));

    expect(result.current.isRunning).toBe(false);
    expect(result.current.reply?.error).toEqual(expect.any(String));
  });

  it('should keep each chat on its own form', async () => {
    const store = createStore();
    const onUpdateFirstForm = jest.fn();
    const onUpdateSecondForm = jest.fn();
    const run = startRun();
    const firstChat = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'a', message: 'm' },
        onUpdate: onUpdateFirstForm,
      }),
      instanceId: 'first-form',
      store,
    });
    const secondChat = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'b', message: 'm' },
        onUpdate: onUpdateSecondForm,
      }),
      instanceId: 'second-form',
      store,
    });

    await sendMessage({ result: firstChat.result, text: 'Require an amount' });

    expect(secondChat.result.current.isRunning).toBe(false);

    await run.finish({
      text: 'Done.',
      formUpdate: { expression: 'isDefined(amount)' },
    });

    expect(onUpdateFirstForm).toHaveBeenCalledTimes(1);
    expect(onUpdateFirstForm).toHaveBeenCalledWith({
      expression: 'isDefined(amount)',
    });
    expect(onUpdateSecondForm).not.toHaveBeenCalled();
  });

  it('should send the earlier exchange and its outcome with the next message', async () => {
    const firstRun = startRun();
    const { result } = renderSettingsFormAi({
      integration: buildIntegration({
        values: { expression: 'a', message: 'm' },
      }),
    });

    await sendMessage({ result, text: 'Require an amount' });
    await firstRun.finish({
      text: 'Done.',
      formUpdate: { expression: 'isDefined(amount)' },
    });

    startRun();
    await sendMessage({ result, text: 'Also require a close date' });

    const [{ variables }] = mockMutate.mock.calls.at(-1);

    expect(variables.input.messages).toEqual([
      { role: 'user', content: 'Require an amount' },
      {
        role: 'assistant',
        content: 'Done.\n\n[Form updates: expression applied]',
      },
      { role: 'user', content: 'Also require a close date' },
    ]);
  });
});
