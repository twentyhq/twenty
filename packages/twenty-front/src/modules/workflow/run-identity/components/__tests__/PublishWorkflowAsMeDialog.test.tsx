import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { MockedProvider } from '@apollo/client/testing/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { useActivateWorkflowVersion } from '@/workflow/hooks/useActivateWorkflowVersion';
import { PublishWorkflowAsMeDialog } from '@/workflow/run-identity/components/PublishWorkflowAsMeDialog';
import {
  ActivateCoreWorkflowVersionDocument,
  RunCoreWorkflowsAsMeDocument,
} from '~/generated/graphql';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const WORKFLOW_ID = '20202020-0000-4000-8000-000000000001';
const VERSION_ID = '20202020-0000-4000-8000-000000000002';

const enqueueToast = jest.fn();
const onActivateError = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast }),
}));

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () =>
    jest.requireActual('@apollo/client/react').useApolloClient(),
}));

const ActivateButton = () => {
  const { activateWorkflowVersion } = useActivateWorkflowVersion();

  return (
    <button
      onClick={() =>
        activateWorkflowVersion({
          coreWorkflowId: WORKFLOW_ID,
          workflowVersionId: VERSION_ID,
        }).catch(onActivateError)
      }
    >
      Activate
    </button>
  );
};

const renderWithRefusal = (subCode: string) => {
  const calls: string[] = [];
  const activateRequest = {
    query: ActivateCoreWorkflowVersionDocument,
    variables: { coreWorkflowVersionId: VERSION_ID },
  };

  render(
    <Provider store={createStore()}>
      <MockedProvider
        mocks={[
          {
            request: activateRequest,
            error: new CombinedGraphQLErrors({
              errors: [
                {
                  message: 'Refused',
                  extensions: {
                    subCode,
                    userFriendlyMessage: 'This workflow runs as Tom.',
                  },
                },
              ],
            }),
          },
          {
            request: {
              query: RunCoreWorkflowsAsMeDocument,
              variables: { input: { coreWorkflowIds: [WORKFLOW_ID] } },
            },
            result: () => {
              calls.push('run as me');

              return { data: { runCoreWorkflowsAsMe: true } };
            },
          },
          {
            request: activateRequest,
            result: () => {
              calls.push('publish');

              return { data: { activateCoreWorkflowVersion: true } };
            },
          },
        ]}
      >
        <ThemeProvider colorScheme="light">
          <I18nProvider i18n={i18n}>
            <ActivateButton />
            <PublishWorkflowAsMeDialog />
          </I18nProvider>
        </ThemeProvider>
      </MockedProvider>
    </Provider>,
  );

  return { calls };
};

describe('PublishWorkflowAsMeDialog', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));
  beforeEach(() => jest.clearAllMocks());

  it('offers to publish as me when the workflow runs as someone else', async () => {
    const { calls } = renderWithRefusal('RUN_IDENTITY_NOT_HELD');

    await userEvent.click(screen.getByText('Activate'));

    expect(await screen.findByText('This workflow runs as Tom.')).toBeVisible();
    expect(calls).toEqual([]);

    await userEvent.click(screen.getByText('Publish and run as me'));

    await waitFor(() => expect(calls).toEqual(['run as me', 'publish']));
    expect(enqueueToast).not.toHaveBeenCalled();
  });

  it('leaves any other refusal to the caller', async () => {
    renderWithRefusal('INVALID_WORKFLOW_VERSION');

    await userEvent.click(screen.getByText('Activate'));

    await waitFor(() => expect(onActivateError).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Publish and run as me')).not.toBeInTheDocument();
  });
});
