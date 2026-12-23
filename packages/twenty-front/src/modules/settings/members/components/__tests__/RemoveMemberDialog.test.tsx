import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { MockedProvider } from '@apollo/client/testing/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { RemoveMemberDialog } from '@/settings/members/components/RemoveMemberDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { DeleteUserWorkspaceDocument } from '~/generated-metadata/graphql';
import {
  GetCoreWorkflowsRunningAsDocument,
  RunCoreWorkflowsAsMeDocument,
} from '~/generated/graphql';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const MEMBER_ID = '20202020-77d5-4cb6-b60a-f4a835a85d61';
const WORKFLOW_ID = '20202020-0000-4000-8000-000000000001';

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: jest.fn() }),
}));

jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () =>
    jest.requireActual('@apollo/client/react').useApolloClient(),
}));

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => true,
}));

const OpenDialogButton = () => {
  const { openDialog } = useDialog();

  return <button onClick={() => openDialog('remove-member')}>Open</button>;
};

const renderDialog = async ({
  workflows,
  hiddenCount = 0,
}: {
  workflows: { id: string; name: string }[];
  hiddenCount?: number;
}) => {
  const calls: string[] = [];

  render(
    <Provider store={createStore()}>
      <MemoryRouter>
        <MockedProvider
          mocks={[
            {
              request: {
                query: GetCoreWorkflowsRunningAsDocument,
                variables: { workspaceMemberId: MEMBER_ID },
              },
              result: {
                data: {
                  coreWorkflowsRunningAs: {
                    __typename: 'CoreWorkflowsByRunIdentity',
                    workflows: workflows.map((workflow) => ({
                      __typename: 'CoreWorkflowDTO',
                      ...workflow,
                    })),
                    hiddenCount,
                  },
                },
              },
            },
            {
              request: {
                query: RunCoreWorkflowsAsMeDocument,
                variables: { input: { coreWorkflowIds: [WORKFLOW_ID] } },
              },
              result: () => {
                calls.push('take over');

                return { data: { runCoreWorkflowsAsMe: true } };
              },
            },
            {
              request: {
                query: DeleteUserWorkspaceDocument,
                variables: { workspaceMemberIdToDelete: MEMBER_ID },
              },
              result: () => {
                calls.push('remove');

                return {
                  data: {
                    deleteUserFromWorkspace: {
                      __typename: 'UserWorkspace',
                      id: 'removed',
                    },
                  },
                };
              },
            },
          ]}
        >
          <ThemeProvider colorScheme="light">
            <I18nProvider i18n={i18n}>
              <OpenDialogButton />
              <RemoveMemberDialog
                dialogId="remove-member"
                member={{
                  id: MEMBER_ID,
                  name: { firstName: 'Jony', lastName: 'Ive' },
                }}
              />
            </I18nProvider>
          </ThemeProvider>
        </MockedProvider>
      </MemoryRouter>
    </Provider>,
  );

  await userEvent.click(screen.getByText('Open'));

  return { calls };
};

describe('RemoveMemberDialog', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));

  it('takes the workflows over before removing the member', async () => {
    const { calls } = await renderDialog({
      workflows: [{ id: WORKFLOW_ID, name: 'Quick Lead' }],
    });

    expect(
      await screen.findByText(/1 active workflow runs as Jony: Quick Lead/),
    ).toBeVisible();

    await userEvent.click(screen.getByText('Take over and remove'));

    await waitFor(() => expect(calls).toEqual(['take over', 'remove']));
  });

  it('removes the member alone when asked to', async () => {
    const { calls } = await renderDialog({
      workflows: [{ id: WORKFLOW_ID, name: 'Quick Lead' }],
    });

    await screen.findByText('Take over and remove');
    await userEvent.click(screen.getByText('Remove member'));

    await waitFor(() => expect(calls).toEqual(['remove']));
  });

  it('counts the private workflows it cannot name', async () => {
    await renderDialog({ workflows: [], hiddenCount: 2 });

    expect(
      await screen.findByText(/2 private workflows that run as Jony/),
    ).toBeVisible();
    expect(screen.queryByText('Take over and remove')).not.toBeInTheDocument();
  });
});
