import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { createServiceAccountKey } from 'src/__tests__/utils/create-service-account-key';
import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { googleChatHealthCheckHandler } from 'src/logic-functions/google-chat-health-check';

describe('checking the health of the Google Chat app', () => {
  let serviceAccountKeyJson: string;

  beforeAll(async () => {
    serviceAccountKeyJson = (await createServiceAccountKey()).json;
  });

  beforeEach(() => {
    vi.stubEnv('GOOGLE_CHAT_PROJECT_NUMBER', '1034227096221');
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', serviceAccountKeyJson);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    stubGoogleChatApi();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is healthy when Google accepts the service account key', async () => {
    await expect(googleChatHealthCheckHandler()).resolves.toEqual({
      status: 'OK',
    });
  });

  it('warns when the server variables are not set', async () => {
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', '');

    await expect(googleChatHealthCheckHandler()).resolves.toMatchObject({
      status: 'WARNING',
      title: 'The Google Chat app is not configured',
    });
  });

  it('warns when the key is not the JSON key file', async () => {
    vi.stubEnv('GOOGLE_CHAT_SERVICE_ACCOUNT_KEY', 'not-json');

    await expect(googleChatHealthCheckHandler()).resolves.toMatchObject({
      status: 'WARNING',
      title: 'The Google Chat app is not configured',
    });
  });

  it('reports an error when Google rejects the key', async () => {
    stubGoogleChatApi({
      tokenFailure: { status: 400, error: 'invalid_grant' },
    });

    await expect(googleChatHealthCheckHandler()).resolves.toMatchObject({
      status: 'ERROR',
      title: 'Google rejected the service account key',
      description: expect.stringContaining('invalid_grant'),
    });
  });

  it('only warns when Google could not be reached', async () => {
    stubGoogleChatApi({ tokenFailure: 'UNREACHABLE' });

    await expect(googleChatHealthCheckHandler()).resolves.toMatchObject({
      status: 'WARNING',
      title: 'The service account key could not be checked',
    });
  });

  it('only warns when Google answers with a server error', async () => {
    stubGoogleChatApi({
      tokenFailure: { status: 503, error: 'backend_error' },
    });

    await expect(googleChatHealthCheckHandler()).resolves.toMatchObject({
      status: 'WARNING',
      title: 'The service account key could not be checked',
    });
  });
});
