import { isDefined } from 'twenty-shared/utils';
import { i18n } from '../shared/i18n';
import { type AuthorizationResponse } from '../types/AuthorizationResponse';
import { authorizationResponseSchema } from '../validation-schemas/authorizationResponseSchema';

const DIALOG_CLOSED_BY_USER_ERROR_CODE = 12006;

export const openAuthorizationDialog = (
  url: string,
): Promise<AuthorizationResponse> =>
  new Promise((resolve, reject) => {
    // office.js loads in a plain browser tab too, but without a host there is no dialog API
    if (!isDefined(Office.context?.ui)) {
      reject(new Error(i18n._('Open Twenty from Outlook to sign in.')));

      return;
    }

    Office.context.ui.displayDialogAsync(
      url,
      { height: 70, width: 40 },
      (result) => {
        if (result.status === Office.AsyncResultStatus.Failed) {
          reject(
            new Error(
              i18n._('Outlook could not open the sign-in window ({code}).', {
                code: result.error.code,
              }),
            ),
          );

          return;
        }

        const dialog = result.value;

        dialog.addEventHandler(
          Office.EventType.DialogMessageReceived,
          (event) => {
            dialog.close();

            if (!('message' in event)) {
              reject(
                new Error(i18n._('The sign-in window stopped unexpectedly.')),
              );

              return;
            }

            try {
              resolve(
                authorizationResponseSchema.parse(JSON.parse(event.message)),
              );
            } catch (error) {
              reject(
                new Error(i18n._('The sign-in window stopped unexpectedly.'), {
                  cause: error,
                }),
              );
            }
          },
        );

        dialog.addEventHandler(
          Office.EventType.DialogEventReceived,
          (event) => {
            const isClosedByUser =
              'error' in event &&
              event.error === DIALOG_CLOSED_BY_USER_ERROR_CODE;

            reject(
              new Error(
                isClosedByUser
                  ? i18n._('Twenty connection was canceled.')
                  : i18n._('The sign-in window stopped unexpectedly.'),
              ),
            );
          },
        );
      },
    );
  });
