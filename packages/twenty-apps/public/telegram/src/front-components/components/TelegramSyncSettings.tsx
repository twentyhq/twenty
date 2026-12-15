import 'twenty-ui/style.css';
import 'twenty-ui/theme-dark.css';
import 'twenty-ui/theme-light.css';

import styled from '@emotion/styled';
import { Fragment, useRef, useState } from 'react';
import { enqueueSnackbar, t, useColorScheme } from 'twenty-sdk/front-component';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import {
  THEME_DARK,
  THEME_LIGHT,
  ThemeProvider,
  themeCssVariables,
} from 'twenty-ui/theme';

import { TELEGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/telegram-settings-route-paths.constant';
import { TelegramAccountBanners } from 'src/front-components/components/TelegramAccountBanners';
import { TelegramAccountField } from 'src/front-components/components/TelegramAccountField';
import { TelegramConnectionSelect } from 'src/front-components/components/TelegramConnectionSelect';
import { TelegramContactAutoCreationSection } from 'src/front-components/components/TelegramContactAutoCreationSection';
import { TelegramImportSection } from 'src/front-components/components/TelegramImportSection';
import { TelegramSettingsSkeleton } from 'src/front-components/components/TelegramSettingsSkeleton';
import { TelegramVisibilitySection } from 'src/front-components/components/TelegramVisibilitySection';
import { OnMountEffect } from 'src/front-components/components/OnMountEffect';
import { TimeoutEffect } from 'src/front-components/components/TimeoutEffect';
import { createSettingsSaveQueue } from 'src/front-components/utils/create-settings-save-queue.util';
import { getNextTelegramSyncProgress } from 'src/front-components/utils/get-next-telegram-sync-progress.util';
import { notifyTelegramHistoryImportEnd } from 'src/front-components/utils/notify-telegram-history-import-end.util';
import { postTelegramSettingsRouteOrThrow } from 'src/front-components/utils/post-telegram-settings-route-or-throw.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';
import { type TelegramSettingsView } from 'src/types/telegram-settings-view.type';

type TelegramSettingsValues = Extract<
  TelegramSettingsView,
  { isConnected: true }
>['settings'];

const HISTORY_IMPORT_POLL_MILLISECONDS = 2000;

const StyledContainer = styled.div`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[8]};
  width: 100%;

  button svg {
    pointer-events: none;
  }
`;

type TelegramSettingsState =
  | { step: 'loading' }
  | { step: 'unavailable' }
  | { step: 'ready'; view: TelegramSettingsView };

export const TelegramSyncSettings = () => {
  const colorScheme = useColorScheme();
  const [state, setState] = useState<TelegramSettingsState>({
    step: 'loading',
  });
  const [pollCount, setPollCount] = useState(0);

  const [isImportRetrying, setIsImportRetrying] = useState(false);
  const [importProgress, setImportProgress] = useState<{
    runId: string;
    progress: number;
  } | null>(null);
  const lastHistoryImportRef = useRef<TelegramHistoryImportState | null>(null);
  const displayedConnectionIdRef = useRef<string | undefined>(undefined);
  const [settingsSaveQueue] = useState(() =>
    createSettingsSaveQueue<TelegramSettingsView>(),
  );

  const showView = (view: TelegramSettingsView) => {
    displayedConnectionIdRef.current = view.isConnected
      ? view.connection.id
      : undefined;

    const historyImport = view.isConnected ? view.historyImport : null;

    notifyTelegramHistoryImportEnd({
      previous: lastHistoryImportRef.current,
      next: historyImport,
    });
    lastHistoryImportRef.current = historyImport;
    setImportProgress((current) =>
      getNextTelegramSyncProgress({ current, historyImport }),
    );
    setState({ step: 'ready', view });
  };

  const showViewIfDisplayed = (view: TelegramSettingsView) => {
    if (
      !view.isConnected ||
      view.connection.id === displayedConnectionIdRef.current
    ) {
      showView(view);
    }
  };

  const loadSettings = async () => {
    const requestedConnectionId = displayedConnectionIdRef.current;

    try {
      const view = await postTelegramSettingsRouteOrThrow({
        routePath: TELEGRAM_SETTINGS_ROUTE_PATHS.get,
        body: { connectedAccountId: requestedConnectionId },
      });

      if (
        !settingsSaveQueue.hasPendingSave() &&
        requestedConnectionId === displayedConnectionIdRef.current
      ) {
        showView(view);
      }
    } catch {
      setState((current) =>
        current.step === 'ready' ? current : { step: 'unavailable' },
      );
    } finally {
      setPollCount((previousPollCount) => previousPollCount + 1);
    }
  };

  const handleSettingsChange = async (
    update: Partial<TelegramSettingsValues>,
  ) => {
    setState((current) => {
      if (current.step !== 'ready' || !current.view.isConnected) {
        return current;
      }

      return {
        step: 'ready',
        view: {
          ...current.view,
          settings: { ...current.view.settings, ...update },
        },
      };
    });

    const connectedAccountId = displayedConnectionIdRef.current;

    await settingsSaveQueue.enqueue({
      save: () =>
        postTelegramSettingsRouteOrThrow({
          routePath: TELEGRAM_SETTINGS_ROUTE_PATHS.update,
          body: { ...update, connectedAccountId },
        }),
      onSaved: showViewIfDisplayed,
      onFailed: async (hasPendingSave) => {
        enqueueSnackbar({
          message: t('Could not save Telegram settings. Try again.'),
          variant: 'error',
        });

        if (!hasPendingSave) {
          await loadSettings();
        }
      },
    });
  };

  const handleRetryImport = async () => {
    const connectedAccountId = displayedConnectionIdRef.current;

    setIsImportRetrying(true);

    try {
      await settingsSaveQueue.whenIdle();

      showViewIfDisplayed(
        await postTelegramSettingsRouteOrThrow({
          routePath: TELEGRAM_SETTINGS_ROUTE_PATHS.syncHistory,
          body: { connectedAccountId },
        }),
      );
    } catch {
      enqueueSnackbar({
        message: t('Could not retry the Telegram import. Try again.'),
        variant: 'error',
      });
    } finally {
      setIsImportRetrying(false);
    }
  };

  const handleConnectionChange = async (connectionId: string) => {
    displayedConnectionIdRef.current = connectionId;
    lastHistoryImportRef.current = null;
    setImportProgress(null);
    setState({ step: 'loading' });

    await settingsSaveQueue.whenIdle();
    await loadSettings();
  };

  const view = state.step === 'ready' ? state.view : undefined;
  const isImportingHistory =
    view?.isConnected && view.historyImport?.status === 'IMPORTING';

  return (
    <ThemeProvider
      colorScheme={colorScheme}
      theme={colorScheme === 'dark' ? THEME_DARK : THEME_LIGHT}
    >
      <StyledContainer>
        <OnMountEffect onMount={loadSettings} />
        {isImportingHistory && (
          <TimeoutEffect
            key={pollCount}
            delayMilliseconds={HISTORY_IMPORT_POLL_MILLISECONDS}
            onTimeout={loadSettings}
          />
        )}
        {state.step === 'loading' && <TelegramSettingsSkeleton />}
        {state.step === 'unavailable' && (
          <InlineBanner
            layout="compact"
            status="error"
            action={
              <InlineBanner.Action onClick={loadSettings}>
                {t('Retry')}
              </InlineBanner.Action>
            }
          >
            {t('Could not load Telegram settings.')}
          </InlineBanner>
        )}
        {view?.isConnected === false && (
          <Section.Root>
            <Section.Header
              title={t('Account')}
              description={t(
                'Connect your Telegram account to choose what gets synced.',
              )}
            />
          </Section.Root>
        )}
        {view?.isConnected === true && (
          <Fragment key={view.connection.id}>
            {view.connections.length > 1 && (
              <TelegramConnectionSelect
                connections={view.connections}
                selectedConnectionId={view.connection.id}
                onChange={handleConnectionChange}
              />
            )}
            <TelegramAccountBanners
              isAuthFailed={view.connection.isAuthFailed}
              historyImport={view.historyImport}
              isImportRetrying={isImportRetrying}
              onRetryImport={handleRetryImport}
            />
            <TelegramAccountField
              name={view.connection.name}
              handle={view.connection.handle}
              historyImport={view.historyImport}
              importProgress={
                importProgress?.runId === view.historyImport?.runId
                  ? importProgress?.progress
                  : undefined
              }
            />
            <TelegramImportSection
              connectedAccountId={view.connection.id}
              importPolicy={view.settings.importPolicy}
              selectedChats={view.settings.selectedChats}
              onChange={(importPolicy) =>
                handleSettingsChange({ importPolicy })
              }
              onSelectedChatsChange={(selectedChats) =>
                handleSettingsChange({ selectedChats })
              }
            />
            <TelegramVisibilitySection
              visibility={view.settings.visibility}
              onChange={(visibility) => handleSettingsChange({ visibility })}
            />
            <TelegramContactAutoCreationSection
              policy={view.settings.contactAutoCreationPolicy}
              onChange={(contactAutoCreationPolicy) =>
                handleSettingsChange({ contactAutoCreationPolicy })
              }
            />
          </Fragment>
        )}
      </StyledContainer>
    </ThemeProvider>
  );
};
