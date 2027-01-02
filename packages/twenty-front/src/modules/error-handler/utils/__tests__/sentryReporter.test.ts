import { MAX_PENDING_SENTRY_REPORTS } from '@/error-handler/constants/MaxPendingSentryReports';
import type * as SentryReporter from '@/error-handler/utils/sentryReporter';

const mockInit = jest.fn();
const mockCaptureException = jest.fn();
const mockCaptureMessage = jest.fn();
const mockSetUser = jest.fn();
const mockFlush = jest.fn().mockResolvedValue(true);

jest.mock('@sentry/react', () => ({
  init: mockInit,
  browserTracingIntegration: jest.fn(),
  globalHandlersIntegration: jest.fn(),
  captureException: mockCaptureException,
  captureMessage: mockCaptureMessage,
  setUser: mockSetUser,
  flush: mockFlush,
}));

const SENTRY_CONFIG = { dsn: 'https://key@sentry.test/1' };
const FLUSH_TIMEOUT_IN_MS = 2_000;

const importFreshSentryReporter = () => {
  let sentryReporter: typeof SentryReporter | undefined;

  jest.isolateModules(() => {
    sentryReporter = jest.requireActual('@/error-handler/utils/sentryReporter');
  });

  return sentryReporter as typeof SentryReporter;
};

const dispatchUncaughtError = (error: Error) =>
  window.dispatchEvent(
    new ErrorEvent('error', {
      message: error.message,
      filename: 'app.js',
      lineno: 1,
      colno: 2,
      error,
    }),
  );

describe('sentryReporter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInit.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    window.onerror = null;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('should send reports captured before initialization, in order, once Sentry is ready', async () => {
    const { captureException, captureMessage, initializeSentry } =
      importFreshSentryReporter();
    const earlyError = new Error('early');

    captureException(earlyError, { tags: { component: 'Test' } });
    captureMessage('early message', 'warning');

    expect(mockCaptureException).not.toHaveBeenCalled();

    await initializeSentry(SENTRY_CONFIG);

    expect(mockCaptureException).toHaveBeenCalledWith(earlyError, {
      tags: { component: 'Test' },
    });
    expect(mockCaptureMessage).toHaveBeenCalledWith('early message', 'warning');
    expect(mockInit.mock.invocationCallOrder[0]).toBeLessThan(
      mockCaptureException.mock.invocationCallOrder[0],
    );
    expect(mockCaptureException.mock.invocationCallOrder[0]).toBeLessThan(
      mockCaptureMessage.mock.invocationCallOrder[0],
    );
  });

  it('should capture synchronously once Sentry is ready', async () => {
    const { captureException, initializeSentry } = importFreshSentryReporter();

    await initializeSentry(SENTRY_CONFIG);
    captureException(new Error('late'));

    expect(mockCaptureException).toHaveBeenCalledTimes(1);
  });

  it('should initialize Sentry only once', async () => {
    const { initializeSentry } = importFreshSentryReporter();

    await Promise.all([
      initializeSentry(SENTRY_CONFIG),
      initializeSentry({ ...SENTRY_CONFIG }),
    ]);

    expect(mockInit).toHaveBeenCalledTimes(1);
  });

  it('should replay held uncaught errors and then leave new ones to Sentry', async () => {
    const { holdUncaughtErrorsUntilSentryIsReady, initializeSentry } =
      importFreshSentryReporter();
    const sentryOnError = jest.fn();
    const earlyError = new Error('early');

    mockInit.mockImplementation(() => {
      window.onerror = sentryOnError;
    });
    holdUncaughtErrorsUntilSentryIsReady();
    dispatchUncaughtError(earlyError);

    await initializeSentry(SENTRY_CONFIG);

    expect(sentryOnError).toHaveBeenCalledTimes(1);
    expect(sentryOnError).toHaveBeenCalledWith(
      'early',
      'app.js',
      1,
      2,
      earlyError,
    );

    dispatchUncaughtError(new Error('late'));

    expect(sentryOnError).toHaveBeenCalledTimes(2);
  });

  it('should limit how many reports it holds', async () => {
    const { captureException, initializeSentry } = importFreshSentryReporter();

    for (let index = 0; index <= MAX_PENDING_SENTRY_REPORTS; index++) {
      captureException(new Error(`early ${index}`));
    }

    await initializeSentry(SENTRY_CONFIG);

    expect(mockCaptureException).toHaveBeenCalledTimes(
      MAX_PENDING_SENTRY_REPORTS,
    );
  });

  it('should send held reports with the user known when they happened', async () => {
    const { captureException, initializeSentry, setSentryUser } =
      importFreshSentryReporter();
    const sentCalls: string[] = [];

    mockSetUser.mockImplementation(({ id }) => sentCalls.push(id));
    mockCaptureException.mockImplementation(({ message }) =>
      sentCalls.push(message),
    );

    captureException(new Error('before user'));
    setSentryUser({ id: 'user' });
    captureException(new Error('after user'));
    await initializeSentry(SENTRY_CONFIG);

    expect(sentCalls).toEqual(['before user', 'user', 'after user']);
  });

  it('should drop reports without loading Sentry when there is no DSN', async () => {
    const { captureException, flushSentry, initializeSentry } =
      importFreshSentryReporter();

    captureException(new Error('early'));

    await expect(initializeSentry({})).resolves.toBeNull();

    captureException(new Error('late'));
    await flushSentry(FLUSH_TIMEOUT_IN_MS);

    expect(mockInit).not.toHaveBeenCalled();
    expect(mockCaptureException).not.toHaveBeenCalled();
  });

  it('should not throw into the app when Sentry cannot start', async () => {
    const { captureException, flushSentry, initializeSentry } =
      importFreshSentryReporter();

    mockInit.mockImplementation(() => {
      throw new Error('Failed to start');
    });
    captureException(new Error('early'));

    await expect(initializeSentry(SENTRY_CONFIG)).resolves.toBeNull();

    expect(() => captureException(new Error('late'))).not.toThrow();
    await expect(flushSentry(FLUSH_TIMEOUT_IN_MS)).resolves.toBeUndefined();
    expect(mockCaptureException).not.toHaveBeenCalled();
  });

  it('should stop waiting for a flush after the timeout when Sentry never gets ready', async () => {
    jest.useFakeTimers();

    const { flushSentry } = importFreshSentryReporter();
    const handleFlushed = jest.fn();

    void flushSentry(FLUSH_TIMEOUT_IN_MS).then(handleFlushed);
    await jest.advanceTimersByTimeAsync(FLUSH_TIMEOUT_IN_MS - 1);

    expect(handleFlushed).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(1);

    expect(handleFlushed).toHaveBeenCalledTimes(1);
  });
});
