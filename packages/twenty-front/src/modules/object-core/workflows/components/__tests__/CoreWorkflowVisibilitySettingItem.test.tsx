import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ToastProvider } from 'twenty-ui/components/feedback';
import { ThemeProvider } from 'twenty-ui/theme';

import { CoreWorkflowVisibilitySettingItem } from '@/object-core/workflows/components/CoreWorkflowVisibilitySettingItem';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { UpdateCoreWorkflowDocument } from '~/generated/graphql';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const WORKFLOW_ID = '20202020-0000-4000-8000-000000000001';

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () =>
    jest.requireActual('@apollo/client/react').useApolloClient(),
}));

const renderSettingItem = ({
  canChangeVisibility,
}: {
  canChangeVisibility: boolean;
}) => {
  const onUpdate = jest.fn();

  render(
    <Provider store={createStore()}>
      <MockedProvider
        mocks={[
          {
            request: {
              query: UpdateCoreWorkflowDocument,
              variables: {
                input: { coreWorkflowId: WORKFLOW_ID, isPrivate: true },
              },
            },
            result: () => {
              onUpdate();

              return {
                data: {
                  updateCoreWorkflow: {
                    __typename: 'CoreWorkflowDTO',
                    id: WORKFLOW_ID,
                    name: 'Quick lead',
                    isPrivate: true,
                    canChangeVisibility: true,
                    updatedAt: '2026-12-24T00:00:00.000Z',
                  },
                },
              };
            },
          },
        ]}
      >
        <ThemeProvider colorScheme="light">
          <I18nProvider i18n={i18n}>
            <ToastProvider>
              <SidePanelList selectableItemIds={[]}>
                <CoreWorkflowVisibilitySettingItem
                  coreWorkflow={{
                    id: WORKFLOW_ID,
                    isPrivate: false,
                    canChangeVisibility,
                  }}
                />
              </SidePanelList>
            </ToastProvider>
          </I18nProvider>
        </ThemeProvider>
      </MockedProvider>
    </Provider>,
  );

  return { onUpdate };
};

describe('CoreWorkflowVisibilitySettingItem', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));

  it('makes the workflow private', async () => {
    const { onUpdate } = renderSettingItem({ canChangeVisibility: true });

    await userEvent.click(screen.getByText('Visibility'));
    await userEvent.click(await screen.findByText('Only you'));

    await waitFor(() => expect(onUpdate).toHaveBeenCalledTimes(1));
  });

  it('stays closed for someone who cannot change it', async () => {
    renderSettingItem({ canChangeVisibility: false });

    await userEvent.click(screen.getByText('Visibility'), {
      pointerEventsCheck: 0,
    });

    expect(screen.queryByText('Only you')).not.toBeInTheDocument();
  });
});
