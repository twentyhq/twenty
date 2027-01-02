import { DEFAULT_SENTRY_TRACES_SAMPLE_RATE } from '@/error-handler/constants/DefaultSentryTracesSampleRate';
import { MAX_PENDING_SENTRY_REPORTS } from '@/error-handler/constants/MaxPendingSentryReports';
import { type SentrySdk } from '@/error-handler/types/SentrySdk';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { type Sentry } from '~/generated-metadata/graphql';

let initializedSentrySdk: SentrySdk | null = null;
let initializationPromise: Promise<SentrySdk | null> | undefined;
let pendingReportCount = 0;
let resolveSentrySdk: (sentrySdk: SentrySdk | null) => void = () => {};

const sentrySdkPromise = new Promise<SentrySdk | null>((resolve) => {
  resolveSentrySdk = resolve;
});

const runWithSentry = (callback: (sentrySdk: SentrySdk) => void) => {
  if (isDefined(initializedSentrySdk)) {
    callback(initializedSentrySdk);
    return;
  }

  void sentrySdkPromise.then((sentrySdk) => {
    if (isDefined(sentrySdk)) {
      callback(sentrySdk);
    }
  });
};

const reportWithSentry = (report: (sentrySdk: SentrySdk) => void) => {
  if (!isDefined(initializedSentrySdk)) {
    if (pendingReportCount >= MAX_PENDING_SENTRY_REPORTS) {
      return;
    }

    pendingReportCount++;
  }

  runWithSentry(report);
};

// Sentry wraps window.onerror, so a replayed error produces the same event as a live one.
const reportUncaughtError = ({
  message,
  filename,
  lineno,
  colno,
  error,
}: ErrorEvent) =>
  reportWithSentry(() =>
    window.onerror?.(message, filename, lineno, colno, error),
  );

const settleSentrySdk = (sentrySdk: SentrySdk | null) => {
  window.removeEventListener('error', reportUncaughtError);
  initializedSentrySdk = sentrySdk;
  resolveSentrySdk(sentrySdk);

  return sentrySdk;
};

const loadAndInitializeSentry = async (sentryConfig: Sentry) => {
  if (!isNonEmptyString(sentryConfig.dsn)) {
    return settleSentrySdk(null);
  }

  try {
    const sentrySdk = await import('@/error-handler/utils/sentrySdk');

    sentrySdk.init({
      environment: sentryConfig.environment ?? undefined,
      release: sentryConfig.release ?? undefined,
      dsn: sentryConfig.dsn,
      // Firefox for iOS can throw from its injected YouTube quality script.
      ignoreErrors: [
        /^(?:TypeError: )?undefined is not an object \(evaluating 'window\.__firefox__\.refresh_youtube_quality_[A-Fa-f0-9]{32}'\)$/,
      ],
      integrations: [
        sentrySdk.browserTracingIntegration({}),
        sentrySdk.globalHandlersIntegration({
          onunhandledrejection: false, // handled in PromiseRejectionEffect
        }),
      ],
      tracePropagationTargets: ['localhost:3001', REACT_APP_SERVER_BASE_URL],
      tracesSampleRate:
        sentryConfig.tracesSampleRate ?? DEFAULT_SENTRY_TRACES_SAMPLE_RATE,
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
    });

    return settleSentrySdk(sentrySdk);
  } catch (error) {
    // oxlint-disable-next-line no-console
    console.error('Failed to initialize Sentry:', error);

    return settleSentrySdk(null);
  }
};

export const initializeSentry = (sentryConfig: Sentry) => {
  initializationPromise ??= loadAndInitializeSentry(sentryConfig);

  return initializationPromise;
};

export const holdUncaughtErrorsUntilSentryIsReady = () =>
  window.addEventListener('error', reportUncaughtError);

export const captureException = (
  ...captureArguments: Parameters<SentrySdk['captureException']>
) =>
  reportWithSentry((sentrySdk) =>
    sentrySdk.captureException(...captureArguments),
  );

export const captureMessage = (
  ...captureArguments: Parameters<SentrySdk['captureMessage']>
) =>
  reportWithSentry((sentrySdk) =>
    sentrySdk.captureMessage(...captureArguments),
  );

// Waits in the same queue as the reports, so each one is sent with the user known when it happened.
export const setSentryUser = (user: Parameters<SentrySdk['setUser']>[0]) =>
  runWithSentry((sentrySdk) => sentrySdk.setUser(user));

export const flushSentry = async (timeoutInMs: number): Promise<void> => {
  await Promise.race([
    sentrySdkPromise.then((sentrySdk) => sentrySdk?.flush(timeoutInMs)),
    new Promise((resolve) => setTimeout(resolve, timeoutInMs)),
  ]);
};
