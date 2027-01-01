import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { CustomException } from 'src/utils/custom-exception';

const getConnectionProviderExceptionUserFriendlyMessage = (
  code: ConnectionProviderExceptionCode,
) => {
  switch (code) {
    case ConnectionProviderExceptionCode.PROVIDER_NOT_FOUND:
      return msg`OAuth provider not found.`;
    case ConnectionProviderExceptionCode.CLIENT_CREDENTIALS_NOT_CONFIGURED:
      return msg`Client credentials are not configured for this OAuth provider.`;
    case ConnectionProviderExceptionCode.TOKEN_EXCHANGE_FAILED:
      return msg`Failed to exchange the authorization code for an access token.`;
    case ConnectionProviderExceptionCode.REFRESH_FAILED:
      return msg`Failed to refresh the access token.`;
    case ConnectionProviderExceptionCode.OAUTH_DISCOVERY_FAILED:
      return msg`We could not connect to this provider. Try again, or contact support if it keeps failing.`;
    case ConnectionProviderExceptionCode.INVALID_STATE:
      return msg`The OAuth state parameter is invalid or expired.`;
    case ConnectionProviderExceptionCode.INVALID_REQUEST:
      return msg`The OAuth request is missing required parameters.`;
    case ConnectionProviderExceptionCode.FORBIDDEN:
      return msg`Not authorized to access this OAuth provider.`;
    case ConnectionProviderExceptionCode.INVALID_CONNECTION_PROVIDER_INPUT:
      return msg`The connection-provider manifest is missing required fields.`;
    case ConnectionProviderExceptionCode.CONNECTION_PROVIDER_NOT_FOUND:
      return msg`Connection provider not found.`;
    case ConnectionProviderExceptionCode.CONNECTION_NOT_FOUND:
      return msg`Connection not found.`;
    case ConnectionProviderExceptionCode.CONNECTION_PROVIDER_NAME_ALREADY_EXISTS:
      return msg`A connection provider with this name already exists for this application.`;
    case ConnectionProviderExceptionCode.ON_CONNECT_LOGIC_FUNCTION_NOT_FOUND:
      return msg`The logic function to run on connect was not found.`;
    case ConnectionProviderExceptionCode.ON_DISCONNECT_LOGIC_FUNCTION_NOT_FOUND:
      return msg`The logic function to run on disconnect was not found.`;
    case ConnectionProviderExceptionCode.ON_DISCONNECT_LOGIC_FUNCTION_FAILED:
      return msg`The logic function to run on disconnect failed.`;
    case ConnectionProviderExceptionCode.CHECK_CONNECTION_LOGIC_FUNCTION_NOT_FOUND:
      return msg`The logic function that checks the connection was not found.`;
    case ConnectionProviderExceptionCode.IDENTIFY_ACCOUNT_LOGIC_FUNCTION_NOT_FOUND:
      return msg`The logic function that identifies the connected account was not found.`;
    case ConnectionProviderExceptionCode.IDENTIFY_ACCOUNT_LOGIC_FUNCTION_FAILED:
      return msg`We could not identify the account you authorized. Please try again.`;
    case ConnectionProviderExceptionCode.RECONNECT_ACCOUNT_MISMATCH:
      return msg`You authorized a different account than the one this connection belongs to.`;
    case ConnectionProviderExceptionCode.ACCOUNT_CONNECTED_BY_ANOTHER_MEMBER:
      return msg`This account is already connected by another member of this workspace.`;
    case ConnectionProviderExceptionCode.AUTHORIZE_LOGIC_FUNCTION_NOT_FOUND:
      return msg`The logic function that starts the connection was not found.`;
    case ConnectionProviderExceptionCode.AUTHORIZE_LOGIC_FUNCTION_FAILED:
      return msg`We could not start the connection. Please try again.`;
    case ConnectionProviderExceptionCode.CALLBACK_LOGIC_FUNCTION_NOT_FOUND:
      return msg`The logic function that completes the connection was not found.`;
    case ConnectionProviderExceptionCode.CALLBACK_LOGIC_FUNCTION_FAILED:
      return msg`We could not complete the connection. Please try again.`;
    case ConnectionProviderExceptionCode.API_KEY_NOT_VERIFIED:
      return msg`We could not verify this key. Check it, or try again later if the service is down.`;
    case ConnectionProviderExceptionCode.API_KEY_MISSING:
      return msg`Enter an API key.`;
    case ConnectionProviderExceptionCode.APPLICATION_CHARGE_DECLINED:
      return msg`We couldn't bill this connection. Update your payment method and try again.`;
    default:
      assertUnreachable(code);
  }
};

export class ConnectionProviderException extends CustomException<ConnectionProviderExceptionCode> {
  readonly appErrorMessage?: string;

  constructor(
    message: string,
    code: ConnectionProviderExceptionCode,
    {
      userFriendlyMessage,
      appErrorMessage,
    }: {
      userFriendlyMessage?: MessageDescriptor;
      appErrorMessage?: string;
    } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getConnectionProviderExceptionUserFriendlyMessage(code),
    });
    this.appErrorMessage = appErrorMessage;
  }
}
