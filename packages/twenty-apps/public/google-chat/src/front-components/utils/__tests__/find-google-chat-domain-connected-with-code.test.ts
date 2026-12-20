import { describe, expect, it } from 'vitest';

import { findGoogleChatDomainConnectedWithCode } from 'src/front-components/utils/find-google-chat-domain-connected-with-code';
import { GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS } from 'src/logic-functions/constants/google-chat-connect-code-lifetime-ms';

const CONNECT_CODE_CREATED_AT_MS = Date.parse('2026-12-20T10:00:00.000Z');
const CONNECT_CODE_EXPIRES_AT_MS =
  CONNECT_CODE_CREATED_AT_MS + GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS;

const DOMAIN_CONNECTED_BEFORE_CODE = {
  domainId: 'earlier-domain',
  connectedByEmail: 'admin@earlier.com',
  connectedAt: '2026-12-20T09:59:59.000Z',
};

const DOMAIN_CONNECTED_AFTER_CODE = {
  domainId: 'acme-domain',
  connectedByEmail: 'admin@acme.com',
  connectedAt: '2026-12-20T10:01:00.000Z',
};

describe('findGoogleChatDomainConnectedWithCode', () => {
  it('finds the organization connected after the code was created', () => {
    expect(
      findGoogleChatDomainConnectedWithCode({
        connectedDomains: [
          DOMAIN_CONNECTED_BEFORE_CODE,
          DOMAIN_CONNECTED_AFTER_CODE,
        ],
        connectCodeExpiresAtMs: CONNECT_CODE_EXPIRES_AT_MS,
      }),
    ).toEqual(DOMAIN_CONNECTED_AFTER_CODE);
  });

  it('ignores organizations connected before the code was created', () => {
    expect(
      findGoogleChatDomainConnectedWithCode({
        connectedDomains: [DOMAIN_CONNECTED_BEFORE_CODE],
        connectCodeExpiresAtMs: CONNECT_CODE_EXPIRES_AT_MS,
      }),
    ).toBeUndefined();
  });
});
