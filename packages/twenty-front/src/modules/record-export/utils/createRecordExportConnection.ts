import { t } from '@lingui/core/macro';
import { print } from 'graphql';
import { createClient } from 'graphql-sse';
import { SESSION_COOKIE_OPT_IN_HEADER_NAME } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import {
  ExportRecordsFromQueryDocument,
  type CreateRecordQueryExportInput,
  type ExportRecordsFromQuerySubscription,
} from '~/generated-metadata/graphql';

export const createRecordExportConnection = () => {
  const serverBaseUrl = REACT_APP_SERVER_BASE_URL.replace(/\/$/, '');
  let cancel: (() => void) | undefined;

  const exportRecords = ({
    input,
    onProgress,
  }: {
    input: CreateRecordQueryExportInput;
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
      client.subscribe<ExportRecordsFromQuerySubscription>(
        { query: print(ExportRecordsFromQueryDocument), variables: { input } },
        {
          next: ({ data, errors }) => {
            if (isSettled) {
              return;
            }
            if (isDefined(errors) && errors.length > 0) {
              finish(new Error(errors[0].message));
              return;
            }
            const recordExport = data?.exportRecordsFromQuery;
            if (!isDefined(recordExport)) {
              return;
            }
            try {
              if (isDefined(recordExport.errorMessage)) {
                throw new Error(recordExport.errorMessage);
              }
              onProgress?.(recordExport.progress);
              if (isDefined(recordExport.downloadPath)) {
                const link = document.createElement('a');
                link.href = `${serverBaseUrl}${recordExport.downloadPath}`;
                link.download = recordExport.filename;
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
