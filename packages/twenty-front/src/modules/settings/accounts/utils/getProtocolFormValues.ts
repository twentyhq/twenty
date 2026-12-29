import { DEFAULT_PROTOCOL_FORM_VALUES } from '@/settings/accounts/constants/DefaultProtocolFormValues';
import { type ProtocolFormValues } from '@/settings/accounts/types/ProtocolFormValues';
import { type AccountType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type ImapSmtpCaldavPublicConnectionParams } from '~/generated-metadata/graphql';

type GetProtocolFormValuesParams = {
  protocol: AccountType;
  savedParameters: ImapSmtpCaldavPublicConnectionParams | null | undefined;
};

export const getProtocolFormValues = ({
  protocol,
  savedParameters,
}: GetProtocolFormValuesParams): ProtocolFormValues => {
  const defaultValues = DEFAULT_PROTOCOL_FORM_VALUES[protocol];

  if (!isDefined(savedParameters)) {
    return defaultValues;
  }

  return {
    ...defaultValues,
    host: savedParameters.host,
    port: savedParameters.port,
    username: savedParameters.username ?? undefined,
    connectionSecurity:
      savedParameters.connectionSecurity ?? defaultValues.connectionSecurity,
  };
};
