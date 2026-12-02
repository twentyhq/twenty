import { i18n } from '../../shared/i18n';

export const runOfficeAsync = <TValue>(
  start: (callback: (result: Office.AsyncResult<TValue>) => void) => void,
): Promise<TValue> =>
  new Promise((resolve, reject) => {
    start((result) => {
      if (result.status === Office.AsyncResultStatus.Succeeded) {
        resolve(result.value);

        return;
      }

      reject(
        new Error(
          i18n._('Outlook could not read or update this draft ({reason}).', {
            reason: result.error.message,
          }),
        ),
      );
    });
  });
