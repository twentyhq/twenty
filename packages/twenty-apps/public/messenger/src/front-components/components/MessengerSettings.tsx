import styled from '@emotion/styled';
import { Fragment, useRef, useState } from 'react';
import { enqueueSnackbar, t } from 'twenty-sdk/front-component';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { MESSENGER_SETTINGS_ROUTE_PATHS } from 'src/constants/messenger-settings.constant';
import { MessengerAccountBanners } from 'src/front-components/components/MessengerAccountBanners';
import { MessengerAccountField } from 'src/front-components/components/MessengerAccountField';
import { MessengerConnectionSelect } from 'src/front-components/components/MessengerConnectionSelect';
import { MessengerContactAutoCreationSection } from 'src/front-components/components/MessengerContactAutoCreationSection';
import { MessengerImportSection } from 'src/front-components/components/MessengerImportSection';
import { MessengerSettingsSkeleton } from 'src/front-components/components/MessengerSettingsSkeleton';
import { MessengerVisibilitySection } from 'src/front-components/components/MessengerVisibilitySection';
import { OnMountEffect } from 'src/front-components/components/OnMountEffect';
import { TimeoutEffect } from 'src/front-components/components/TimeoutEffect';
import { createSettingsSaveQueue } from 'src/front-components/utils/create-settings-save-queue.util';
import { getNextMessengerSyncProgress } from 'src/front-components/utils/get-next-messenger-sync-progress.util';
import { notifyMessengerHistoryImportEnd } from 'src/front-components/utils/notify-messenger-history-import-end.util';
import { postMessengerSettingsRouteOrThrow } from 'src/front-components/utils/post-messenger-settings-route-or-throw.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';
import { type MessengerSettingsView } from 'src/types/messenger-settings-view.type';

type MessengerSettingsValues = Extract<
  MessengerSettingsView,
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

type MessengerSettingsState =
  | { step: 'loading' }
  | { step: 'unavailable' }
  | { step: 'ready'; view: MessengerSettingsView };

export const MessengerSettings = () => {
  const [state, setState] = useState<MessengerSettingsState>({
    step: 'loading',
  });
  const [pollCount, setPollCount] = useState(0);

  const [isImportRetrying, setIsImportRetrying] = useState(false);
  const [importProgress, setImportProgress] = useState<{
    runId: string;
    progress: number;
  } | null>(null);
  const lastHistoryImportRef = useRef<MessengerHistoryImportState | null>(null);
  const displayedConnectionIdRef = useRef<string | undefined>(undefined);
  const [settingsSaveQueue] = useState(() =>
    createSettingsSaveQueue<MessengerSettingsView>(),
  );

  const showView = (view: MessengerSettingsView) => {
    displayedConnectionIdRef.current = view.isConnected
      ? view.connection.id
      : undefined;

    const historyImport = view.isConnected ? view.historyImport : null;

    notifyMessengerHistoryImportEnd({
      previous: lastHistoryImportRef.current,
      next: historyImport,
    });
    lastHistoryImportRef.current = historyImport;
    setImportProgress((current) =>
      getNextMessengerSyncProgress({ current, historyImport }),
    );
    setState({ step: 'ready', view });
  };

  const showViewIfDisplayed = (view: MessengerSettingsView) => {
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
      const view = await postMessengerSettingsRouteOrThrow({
        routePath: MESSENGER_SETTINGS_ROUTE_PATHS.get,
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
    update: Partial<MessengerSettingsValues>,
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
        postMessengerSettingsRouteOrThrow({
          routePath: MESSENGER_SETTINGS_ROUTE_PATHS.update,
          body: { ...update, connectedAccountId },
        }),
      onSaved: showViewIfDisplayed,
      onFailed: async (hasPendingSave) => {
        enqueueSnackbar({
          message: t('Could not save Messenger settings. Try again.'),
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
        await postMessengerSettingsRouteOrThrow({
          routePath: MESSENGER_SETTINGS_ROUTE_PATHS.syncHistory,
          body: { connectedAccountId },
        }),
      );
    } catch {
      enqueueSnackbar({
        message: t('Could not retry the Messenger import. Try again.'),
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
    <StyledContainer>
      <OnMountEffect onMount={loadSettings} />
      {isImportingHistory && (
        <TimeoutEffect
          key={pollCount}
          delayMilliseconds={HISTORY_IMPORT_POLL_MILLISECONDS}
          onTimeout={loadSettings}
        />
      )}
      {state.step === 'loading' && <MessengerSettingsSkeleton />}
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
          {t('Could not load Messenger settings.')}
        </InlineBanner>
      )}
      {view?.isConnected === false && (
        <Section.Root>
          <Section.Header
            title={t('Account')}
            description={t(
              'Connect your Messenger account to choose what gets synced.',
            )}
          />
        </Section.Root>
      )}
      {view?.isConnected === true && (
        <Fragment key={view.connection.id}>
          {view.connections.length > 1 && (
            <MessengerConnectionSelect
              connections={view.connections}
              selectedConnectionId={view.connection.id}
              onChange={handleConnectionChange}
            />
          )}
          <MessengerAccountBanners
            isAuthFailed={view.connection.isAuthFailed}
            historyImport={view.historyImport}
            isImportRetrying={isImportRetrying}
            onRetryImport={handleRetryImport}
          />
          <MessengerAccountField
            name={view.connection.name}
            handle={view.connection.handle}
            historyImport={view.historyImport}
            importProgress={
              importProgress?.runId === view.historyImport?.runId
                ? importProgress?.progress
                : undefined
            }
          />
          <MessengerImportSection
            connectedAccountId={view.connection.id}
            importPolicy={view.settings.importPolicy}
            selectedChats={view.settings.selectedChats}
            onChange={(importPolicy) => handleSettingsChange({ importPolicy })}
            onSelectedChatsChange={(selectedChats) =>
              handleSettingsChange({ selectedChats })
            }
          />
          <MessengerVisibilitySection
            visibility={view.settings.visibility}
            onChange={(visibility) => handleSettingsChange({ visibility })}
          />
          <MessengerContactAutoCreationSection
            policy={view.settings.contactAutoCreationPolicy}
            onChange={(contactAutoCreationPolicy) =>
              handleSettingsChange({ contactAutoCreationPolicy })
            }
          />
        </Fragment>
      )}
    </StyledContainer>
  );
};
