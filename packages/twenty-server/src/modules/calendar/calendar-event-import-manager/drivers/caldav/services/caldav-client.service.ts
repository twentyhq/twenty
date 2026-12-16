import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import tsdav, { type DAVAccount, DAVClient } from 'tsdav';
import { isDefined } from 'twenty-shared/utils';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { createBasicDigestAuthFetch } from 'src/modules/calendar/calendar-event-import-manager/drivers/caldav/lib/auth/create-basic-digest-auth-fetch';

type CalDavConnectionParams = {
  serverUrl: string;
  username: string;
  password: string;
};

@Injectable()
export class CalDavClientService {
  constructor(
    private readonly secureHttpClientService: SecureHttpClientService,
  ) {}

  async getClient(input: CalDavConnectionParams): Promise<DAVClient> {
    const ssrfSafeFetch = this.secureHttpClientService.createSsrfSafeFetch();
    const fetch = createBasicDigestAuthFetch(
      input.username,
      input.password,
      ssrfSafeFetch,
    );

    const client = new DAVClient({
      serverUrl: input.serverUrl,
      credentials: { username: input.username, password: input.password },
      authMethod: 'Custom',
      // our fetch handles Basic+Digest itself; no-op authFunction so tsdav doesn't add its own header on top
      authFunction: async () => ({}),
      defaultAccountType: 'caldav',
      fetch,
    });

    try {
      await client.login();
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !error.message.toLowerCase().includes('cannot find homeurl')
      ) {
        throw error;
      }

      const account = await this.discoverAccountFromFirstHomeSetResponse({
        client,
        fetch,
      });

      if (!isDefined(account)) {
        throw error;
      }

      client.account = account;
    }

    return client;
  }

  // cPanel's cpdavd answers with href "/"; like Thunderbird, read the home set from the first response.
  private async discoverAccountFromFirstHomeSetResponse({
    client,
    fetch,
  }: {
    client: DAVClient;
    fetch: typeof globalThis.fetch;
  }): Promise<DAVAccount | undefined> {
    const account: DAVAccount = {
      serverUrl: client.serverUrl,
      credentials: client.credentials,
      accountType: 'caldav',
    };

    const rootUrl = await tsdav.serviceDiscovery({ account, fetch });
    const principalUrl = await tsdav.fetchPrincipalUrl({
      account: { ...account, rootUrl },
      fetch,
    });

    const [response] = await client.propfind({
      url: principalUrl,
      props: { 'c:calendar-home-set': {} },
      depth: '0',
    });

    const homeSetHref = response?.ok
      ? response.props?.calendarHomeSet?.href
      : undefined;

    if (!isNonEmptyString(homeSetHref)) {
      return undefined;
    }

    return {
      ...account,
      rootUrl,
      principalUrl,
      homeUrl: new URL(homeSetHref, rootUrl).href,
    };
  }
}
