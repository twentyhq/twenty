import { isNonEmptyString } from '@sniptt/guards';

import { AircallApiError } from 'src/logic-functions/types/aircall-api-error';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const AIRCALL_API_BASE_URL = 'https://api.aircall.io';
// Leaves room inside the 10 second cap Twenty puts on the identify function
const AIRCALL_API_REQUEST_TIMEOUT_MILLISECONDS = 8_000;

export class AircallApiService {
  // The key is the Aircall API ID and API token joined by a colon
  constructor(private readonly apiKey: string) {}

  async getCompanyNameOrThrow(): Promise<string> {
    const path = '/v1/company';
    const body = await this.getOrThrow(path);

    if (
      !isJsonRecord(body) ||
      !isJsonRecord(body.company) ||
      !isNonEmptyString(body.company.name)
    ) {
      throw new AircallApiError({
        path,
        reason: 'returned an unexpected response',
      });
    }

    return body.company.name;
  }

  private async getOrThrow(path: string): Promise<unknown> {
    const response = await fetch(`${AIRCALL_API_BASE_URL}${path}`, {
      headers: {
        Authorization: `Basic ${Buffer.from(this.apiKey).toString('base64')}`,
      },
      signal: AbortSignal.timeout(AIRCALL_API_REQUEST_TIMEOUT_MILLISECONDS),
    }).catch((error: unknown) => {
      throw new AircallApiError({
        path,
        reason: `could not be reached: ${toErrorMessage(error)}`,
      });
    });

    if (!response.ok) {
      throw new AircallApiError({
        path,
        reason: `answered HTTP ${response.status}`,
        status: response.status,
      });
    }

    return response.json().catch((error: unknown) => {
      throw new AircallApiError({
        path,
        reason: `returned an unreadable response: ${toErrorMessage(error)}`,
      });
    });
  }
}
