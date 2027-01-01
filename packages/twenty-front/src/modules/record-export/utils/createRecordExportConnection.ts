import { t } from '@lingui/core/macro';
import { print } from 'graphql';
import { createClient } from 'graphql-sse';
import { SESSION_COOKIE_OPT_IN_HEADER_NAME } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import {
  ExportQueryResultsDocument,
  type ExportQueryResultsInput,
  type ExportQueryResultsSubscription,
} from '~/generated-metadata/graphql';

export const createRecordExportConnection = () => {
  const serverBaseUrl = REACT_APP_SERVER_BASE_URL.replace(/\/$/, '');
  let cancel: (() => void) | undefined;

  const exportRecords = ({
    input,
    onProgress,
  }: {
    input: ExportQueryResultsInput;
    onProgress?: (progress: number) => void;
  }): Promise<void> => {
    cancel?.();
    onProgress?.(0);
    const client = createClient({
      url: `${serverBaseUrl}/metadata`,
      credentials: 'include',
      headers: { [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1' },
      retryAttempts: 0,
    });

    return new Promise<void>((resolve, reject) => {
      let isSettled = false;
      const finish = (error?: Error) => {
        if (isSettled) {
          return;
        }
        isSettled = true;
        client.dispose();
        cancel = undefined;
        if (isDefined(error)) {
          reject(error);
        } else {
          resolve();
        }
      };
      cancel = () => finish();
      client.subscribe<ExportQueryResultsSubscription>(
        { query: print(ExportQueryResultsDocument), variables: { input } },
        {
          next: ({ data, errors }) => {
            if (isSettled) {
              return;
            }
            if (isDefined(errors) && errors.length > 0) {
              finish(new Error(errors[0].message));
              return;
            }
            const recordExport = data?.exportQueryResults;
            if (!isDefined(recordExport)) {
              return;
            }
            try {
              if (isDefined(recordExport.errorMessage)) {
                throw new Error(recordExport.errorMessage);
              }
              onProgress?.(recordExport.progress);
              if (isDefined(recordExport.downloadPath)) {
                // No download attribute: WebKit then sends no Sec-Fetch-Mode, so the session cookie is refused.
                const link = document.createElement('a');
                link.href = `${serverBaseUrl}${recordExport.downloadPath}`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                finish();
              }
            } catch (error) {
              finish(error instanceof Error ? error : new Error(String(error)));
            }
          },
          error: () =>
            finish(
              new Error(t`The export connection was lost. Please try again.`),
            ),
          complete: () =>
            finish(new Error(t`The export was interrupted. Please try again.`)),
        },
      );
    });
  };

  return { exportRecords, cancel: () => cancel?.() };
};
