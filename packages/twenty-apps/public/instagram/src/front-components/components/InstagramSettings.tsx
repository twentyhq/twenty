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

import { INSTAGRAM_SETTINGS_ROUTE_PATHS } from 'src/constants/instagram-settings-route-paths.constant';
import { InstagramAccountBanners } from 'src/front-components/components/InstagramAccountBanners';
import { InstagramAccountField } from 'src/front-components/components/InstagramAccountField';
import { InstagramConnectionSelect } from 'src/front-components/components/InstagramConnectionSelect';
import { InstagramContactAutoCreationSection } from 'src/front-components/components/InstagramContactAutoCreationSection';
import { InstagramImportSection } from 'src/front-components/components/InstagramImportSection';
import { InstagramSettingsSkeleton } from 'src/front-components/components/InstagramSettingsSkeleton';
import { InstagramVisibilitySection } from 'src/front-components/components/InstagramVisibilitySection';
import { OnMountEffect } from 'src/front-components/components/OnMountEffect';
import { TimeoutEffect } from 'src/front-components/components/TimeoutEffect';
import { createSettingsSaveQueue } from 'src/front-components/utils/create-settings-save-queue.util';
import { getNextInstagramSyncProgress } from 'src/front-components/utils/get-next-instagram-sync-progress.util';
import { notifyInstagramHistoryImportEnd } from 'src/front-components/utils/notify-instagram-history-import-end.util';
import { postInstagramSettingsRouteOrThrow } from 'src/front-components/utils/post-instagram-settings-route-or-throw.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';
import { type InstagramSettingsView } from 'src/types/instagram-settings-view.type';

type InstagramSettingsValues = Extract<
  InstagramSettingsView,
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

type InstagramSettingsState =
  | { step: 'loading' }
  | { step: 'unavailable' }
  | { step: 'ready'; view: InstagramSettingsView };

export const InstagramSettings = () => {
  const colorScheme = useColorScheme();
  const [state, setState] = useState<InstagramSettingsState>({
    step: 'loading',
  });
  const [pollCount, setPollCount] = useState(0);

  const [isImportRetrying, setIsImportRetrying] = useState(false);
  const [importProgress, setImportProgress] = useState<{
    runId: string;
    progress: number;
  } | null>(null);
  const lastHistoryImportRef = useRef<InstagramHistoryImportState | null>(null);
  const displayedConnectionIdRef = useRef<string | undefined>(undefined);
  const [settingsSaveQueue] = useState(() =>
    createSettingsSaveQueue<InstagramSettingsView>(),
  );

  const showView = (view: InstagramSettingsView) => {
    displayedConnectionIdRef.current = view.isConnected
      ? view.connection.id
      : undefined;

    const historyImport = view.isConnected ? view.historyImport : null;

    notifyInstagramHistoryImportEnd({
      previous: lastHistoryImportRef.current,
      next: historyImport,
    });
    lastHistoryImportRef.current = historyImport;
    setImportProgress((current) =>
      getNextInstagramSyncProgress({ current, historyImport }),
    );
    setState({ step: 'ready', view });
  };

  const showViewIfDisplayed = (view: InstagramSettingsView) => {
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
      const view = await postInstagramSettingsRouteOrThrow({
        routePath: INSTAGRAM_SETTINGS_ROUTE_PATHS.get,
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
    update: Partial<InstagramSettingsValues>,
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
        postInstagramSettingsRouteOrThrow({
          routePath: INSTAGRAM_SETTINGS_ROUTE_PATHS.update,
          body: { ...update, connectedAccountId },
        }),
      onSaved: showViewIfDisplayed,
      onFailed: async (hasPendingSave) => {
        enqueueSnackbar({
          message: t('Could not save Instagram settings. Try again.'),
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
        await postInstagramSettingsRouteOrThrow({
          routePath: INSTAGRAM_SETTINGS_ROUTE_PATHS.syncHistory,
          body: { connectedAccountId },
        }),
      );
    } catch {
      enqueueSnackbar({
        message: t('Could not retry the Instagram import. Try again.'),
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
        {state.step === 'loading' && <InstagramSettingsSkeleton />}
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
            {t('Could not load Instagram settings.')}
          </InlineBanner>
        )}
        {view?.isConnected === false && (
          <Section.Root>
            <Section.Header
              title={t('Account')}
              description={t(
                'Connect your Instagram account to choose what gets synced.',
              )}
            />
          </Section.Root>
        )}
        {view?.isConnected === true && (
          <Fragment key={view.connection.id}>
            {view.connections.length > 1 && (
              <InstagramConnectionSelect
                connections={view.connections}
                selectedConnectionId={view.connection.id}
                onChange={handleConnectionChange}
              />
            )}
            <InstagramAccountBanners
              isAuthFailed={view.connection.isAuthFailed}
              historyImport={view.historyImport}
              isImportRetrying={isImportRetrying}
              onRetryImport={handleRetryImport}
            />
            <InstagramAccountField
              name={view.connection.name}
              handle={view.connection.handle}
              historyImport={view.historyImport}
              importProgress={
                importProgress?.runId === view.historyImport?.runId
                  ? importProgress?.progress
                  : undefined
              }
            />
            <InstagramImportSection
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
            <InstagramVisibilitySection
              visibility={view.settings.visibility}
              onChange={(visibility) => handleSettingsChange({ visibility })}
            />
            <InstagramContactAutoCreationSection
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
