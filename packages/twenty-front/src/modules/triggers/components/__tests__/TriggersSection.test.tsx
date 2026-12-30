import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TriggersSection } from '@/triggers/components/TriggersSection';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRouteTriggerSettings } from '@/triggers/utils/buildDefaultRouteTriggerSettings';
import { TriggerType } from '~/generated-metadata/graphql';

const mockDeleteTrigger = jest.fn();
const mockUpdateTriggerIsActive = jest.fn();
const mockOpenTriggerPage = jest.fn();
const mockOpenTriggerTypePage = jest.fn();
let mockTriggers: Trigger[] = [];

jest.mock('@/triggers/hooks/usePersistTrigger', () => ({
  usePersistTrigger: () => ({
    deleteTrigger: mockDeleteTrigger,
    updateTriggerIsActive: mockUpdateTriggerIsActive,
  }),
}));

jest.mock('@/triggers/hooks/useTriggersOfTarget', () => ({
  useTriggersOfTarget: () => ({ triggers: mockTriggers, isLoading: false }),
}));

jest.mock('@/triggers/hooks/useOpenTriggerSidePanelPage', () => ({
  useOpenTriggerSidePanelPage: () => ({
    openTriggerPage: mockOpenTriggerPage,
    openTriggerTypePage: mockOpenTriggerTypePage,
  }),
}));

jest.mock('@/triggers/hooks/useAppEvents', () => ({
  useAppEvents: () => ({
    appEvents: [],
    selectableAppEvents: [],
    isLoading: false,
  }),
}));

const FUNCTION_TARGET_ID: TriggerTargetId = { logicFunctionId: 'function-1' };

const buildTrigger = (
  trigger: Pick<Trigger, 'id' | 'type' | 'settings'>,
): Trigger => ({
  __typename: 'Trigger',
  applicationId: 'application-1',
  isActive: true,
  logicFunctionId: 'function-1',
  agentId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...trigger,
});

const ROUTE_TRIGGER = buildTrigger({
  id: 'route',
  type: TriggerType.ROUTE,
  settings: buildDefaultRouteTriggerSettings('/hello'),
});

const CRON_TRIGGER = buildTrigger({
  id: 'cron',
  type: TriggerType.CRON,
  settings: buildDefaultCronTriggerSettings('0 * * * *'),
});

const renderSection = ({
  targetId = FUNCTION_TARGET_ID,
  isReadOnly = false,
}: {
  targetId?: TriggerTargetId;
  isReadOnly?: boolean;
} = {}) =>
  render(
    <I18nProvider i18n={i18n}>
      <TriggersSection targetId={targetId} isReadOnly={isReadOnly} />
    </I18nProvider>,
  );

describe('TriggersSection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTriggers = [ROUTE_TRIGGER, CRON_TRIGGER];
  });

  it('lists several triggers and deletes only the chosen one', async () => {
    mockTriggers = [
      ROUTE_TRIGGER,
      { ...ROUTE_TRIGGER, id: 'second' },
      CRON_TRIGGER,
    ];
    renderSection();

    expect(screen.getAllByText('POST /hello')).toHaveLength(2);
    await userEvent.click(
      screen.getAllByRole('button', { name: /^Remove .*POST \/hello$/ })[1],
    );

    expect(mockDeleteTrigger).toHaveBeenCalledTimes(1);
    expect(mockDeleteTrigger).toHaveBeenCalledWith('second');
  });

  it('opens the editor of a trigger and the list of types', async () => {
    renderSection();

    await userEvent.click(
      screen.getByRole('button', { name: /^Edit .*POST \/hello$/ }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add trigger' }));

    expect(mockOpenTriggerPage).toHaveBeenCalledWith({
      targetId: FUNCTION_TARGET_ID,
      trigger: ROUTE_TRIGGER,
    });
    expect(mockOpenTriggerTypePage).toHaveBeenCalledWith(FUNCTION_TARGET_ID);
  });

  it('only pauses and shows the triggers shipped by an app', async () => {
    renderSection({ isReadOnly: true });

    expect(
      screen.queryByRole('button', { name: /Edit|Remove|Add trigger/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: /^Pause .*POST \/hello$/ }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: /^View .*POST \/hello$/ }),
    );

    expect(mockUpdateTriggerIsActive).toHaveBeenCalledWith({
      id: 'route',
      isActive: false,
    });
    expect(mockOpenTriggerPage).toHaveBeenCalledTimes(1);
  });

  it('says that a trigger is paused and resumes it', async () => {
    mockTriggers = [{ ...ROUTE_TRIGGER, isActive: false }];
    renderSection();

    expect(screen.getByText('POST /hello · Paused')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Resume/ }));

    expect(mockUpdateTriggerIsActive).toHaveBeenCalledWith({
      id: 'route',
      isActive: true,
    });
  });

  it('explains when a target without triggers runs', () => {
    mockTriggers = [];
    renderSection({ targetId: { agentId: 'agent-1' } });

    expect(
      screen.getByText(
        'This agent only runs when a workflow, an app or the API calls it.',
      ),
    ).toBeInTheDocument();
  });
});
