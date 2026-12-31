import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { TriggerTypeList } from '@/triggers/components/TriggerTypeList';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { TriggerType } from '~/generated-metadata/graphql';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const mockCreateTrigger = jest.fn();
const mockOpenTriggerPage = jest.fn();
const mockPerson = getMockObjectMetadataItemOrThrow('person');

jest.mock('@/triggers/hooks/usePersistTrigger', () => ({
  usePersistTrigger: () => ({
    createTrigger: mockCreateTrigger,
    isPersistingTriggerList: false,
  }),
}));

jest.mock('@/triggers/hooks/useTriggersOfTarget', () => ({
  useTriggersOfTarget: () => ({ triggers: [], isLoading: false }),
}));

jest.mock('@/triggers/hooks/useOpenTriggerSidePanelPage', () => ({
  useOpenTriggerSidePanelPage: () => ({ openTriggerPage: mockOpenTriggerPage }),
}));

jest.mock('@/object-metadata/hooks/useFilteredObjectMetadataItems', () => ({
  useFilteredObjectMetadataItems: () => ({ objectMetadataItems: [mockPerson] }),
}));

jest.mock('@/object-metadata/hooks/useGetIsMetadataItemCustom', () => ({
  useGetIsMetadataItemCustom:
    () =>
    ({ applicationId }: { applicationId: string }) =>
      applicationId === 'workspace-application',
}));

jest.mock('@/triggers/hooks/useAppEvents', () => ({
  useAppEvents: () => ({
    selectableAppEvents: [
      {
        universalIdentifier: 'twenty-event',
        applicationId: 'twenty-application',
        label: 'Data export requested',
        isSystemEvent: true,
      },
      {
        universalIdentifier: 'own-event',
        applicationId: 'workspace-application',
        label: 'Order shipped',
        isSystemEvent: false,
      },
      {
        universalIdentifier: 'other-event',
        applicationId: 'installed-application',
        label: 'Message received',
        isSystemEvent: false,
      },
    ],
    isLoading: false,
  }),
}));

jest.mock('@/triggers/components/AppEventIcon', () => ({
  AppEventIcon: () => null,
}));

const renderList = (targetId: TriggerTargetId) =>
  render(
    <I18nProvider i18n={i18n}>
      <MemoryRouter>
        <TriggerTypeList targetId={targetId} />
      </MemoryRouter>
    </I18nProvider>,
  );

describe('TriggerTypeList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateTrigger.mockResolvedValue({ id: 'created' });
  });

  it('adds a route to a function and opens it', async () => {
    renderList({ logicFunctionId: 'function-1' });

    await userEvent.click(screen.getByRole('button', { name: /Webhook/ }));

    expect(mockCreateTrigger).toHaveBeenCalledTimes(1);
    expect(mockCreateTrigger).toHaveBeenCalledWith({
      targetId: { logicFunctionId: 'function-1' },
      type: TriggerType.ROUTE,
      settings: expect.objectContaining({
        path: expect.stringMatching(/^\/.+/),
        httpMethods: ['POST'],
      }),
    });
    expect(mockOpenTriggerPage).toHaveBeenCalledTimes(1);
    expect(mockOpenTriggerPage).toHaveBeenCalledWith({
      targetId: { logicFunctionId: 'function-1' },
      trigger: { id: 'created' },
    });
  });

  it('says why an agent cannot use a route or every record change', async () => {
    renderList({ agentId: 'agent-1' });

    expect(
      screen.getByText("Agents can't answer HTTP requests"),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Agents need a specific object and event'),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText('Webhook'));

    expect(mockCreateTrigger).not.toHaveBeenCalled();
  });

  it('offers the events of the workspace application and of Twenty', async () => {
    renderList({ agentId: 'agent-1' });

    expect(screen.queryByText('Message received')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Order shipped'));

    expect(mockCreateTrigger).toHaveBeenCalledTimes(1);
    expect(mockCreateTrigger).toHaveBeenCalledWith({
      targetId: { agentId: 'agent-1' },
      type: TriggerType.APP_EVENT,
      settings: {
        __typename: 'TriggerAppEventSettings',
        eventUniversalIdentifier: 'own-event',
        connectedAccountId: null,
        condition: null,
      },
    });
  });
  it('keeps system events collapsed until they are expanded', async () => {
    renderList({ agentId: 'agent-1' });

    const dataExport = { name: 'Data export requested' };

    expect(screen.queryByRole('button', dataExport)).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Expand System events' }),
    );
    await userEvent.click(screen.getByRole('button', dataExport));

    expect(mockCreateTrigger).toHaveBeenCalledWith(
      expect.objectContaining({
        type: TriggerType.APP_EVENT,
        settings: expect.objectContaining({
          eventUniversalIdentifier: 'twenty-event',
        }),
      }),
    );
  });
});
