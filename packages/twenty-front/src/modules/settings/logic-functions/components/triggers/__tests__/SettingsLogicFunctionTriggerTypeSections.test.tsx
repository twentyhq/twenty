import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SettingsLogicFunctionTriggerTypeSections } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerTypeSections';
import { type Trigger } from '@/triggers/types/Trigger';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { TriggerType } from '~/generated-metadata/graphql';

const mockCreateTrigger = jest.fn();
const mockDeleteTrigger = jest.fn();
const mockUpdateTriggerIsActive = jest.fn();

jest.mock('@/triggers/hooks/usePersistTrigger', () => ({
  usePersistTrigger: () => ({
    createTrigger: mockCreateTrigger,
    deleteTrigger: mockDeleteTrigger,
    updateTriggerSettings: jest.fn(),
    updateTriggerIsActive: mockUpdateTriggerIsActive,
    isPersistingTriggerList: false,
  }),
}));

jest.mock(
  '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerFields',
  () => ({
    SettingsLogicFunctionTriggerFields: ({
      trigger,
    }: {
      trigger: { id: string };
    }) => <div>{trigger.id}</div>,
  }),
);

const DEFAULT_SETTINGS = buildDefaultCronTriggerSettings('0 * * * *');

const buildTrigger = (id: string, type = TriggerType.CRON): Trigger => ({
  __typename: 'Trigger',
  id,
  applicationId: 'application-1',
  type,
  isActive: true,
  logicFunctionId: 'function-1',
  agentId: null,
  settings: DEFAULT_SETTINGS,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const renderSections = ({
  triggers,
  readonly = false,
}: {
  triggers: Trigger[];
  readonly?: boolean;
}) =>
  render(
    <I18nProvider i18n={i18n}>
      <SettingsLogicFunctionTriggerTypeSections
        logicFunctionId="function-1"
        type={TriggerType.CRON}
        title="Cron"
        description="Runs on a schedule"
        triggers={triggers}
        defaultSettings={DEFAULT_SETTINGS}
        readonly={readonly}
      />
    </I18nProvider>,
  );

describe('SettingsLogicFunctionTriggerTypeSections', () => {
  beforeAll(() => {
    // jsdom has no PointerEvent, which the switch dispatches on click
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  beforeEach(() => jest.clearAllMocks());

  it('creates a trigger when the type is switched on', async () => {
    renderSections({ triggers: [buildTrigger('route', TriggerType.ROUTE)] });

    await userEvent.click(screen.getByRole('switch', { name: 'Cron' }));

    expect(mockCreateTrigger).toHaveBeenCalledWith({
      targetId: { logicFunctionId: 'function-1' },
      type: TriggerType.CRON,
      settings: DEFAULT_SETTINGS,
    });
  });

  it('shows every trigger of the type and deletes the one switched off', async () => {
    renderSections({
      triggers: [buildTrigger('first'), buildTrigger('second')],
    });

    expect(screen.getByText('first')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('switch', { name: 'Cron' })[1]);

    expect(mockDeleteTrigger).toHaveBeenCalledWith('second');
  });

  it('pauses but does not remove the trigger of an installed app', async () => {
    renderSections({ triggers: [buildTrigger('shipped')], readonly: true });

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Pause Cron' }));

    expect(mockUpdateTriggerIsActive).toHaveBeenCalledWith({
      id: 'shipped',
      isActive: false,
    });
  });

  it('shows a paused trigger and resumes it', async () => {
    renderSections({
      triggers: [{ ...buildTrigger('paused'), isActive: false }],
    });

    expect(screen.getByText('Runs on a schedule · Paused')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Resume Cron' }));

    expect(mockUpdateTriggerIsActive).toHaveBeenCalledWith({
      id: 'paused',
      isActive: true,
    });
  });

  it('hides a type that an installed app does not use', () => {
    renderSections({ triggers: [], readonly: true });

    expect(screen.queryByText('Cron')).not.toBeInTheDocument();
  });
});
