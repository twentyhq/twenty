import { i18n } from '../../shared/i18n';

export const readEmailBody = (
  item: Pick<Office.MessageRead, 'body'>,
): Promise<string> =>
  new Promise((resolve, reject) => {
    item.body.getAsync(Office.CoercionType.Text, (result) => {
      if (result.status === Office.AsyncResultStatus.Succeeded) {
        resolve(result.value);

        return;
      }

      reject(
        new Error(
          i18n._('Outlook could not read this email ({reason}).', {
            reason: result.error.message,
          }),
        ),
      );
    });
  });
