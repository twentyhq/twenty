import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useToast } from 'twenty-ui/components/feedback';

import { useMutation } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import {
  type ConnectionParametersInput,
  EmailConnectionSecurity,
  type ImapSmtpCaldavPublicConnectionParams,
  SaveImapSmtpCaldavAccountDocument,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

import { type ImapSmtpCaldavAccountInput } from '@/accounts/types/ImapSmtpCaldavAccountInput';
import {
  isProtocolConfigured,
  isProtocolConfiguredForUpdate,
} from '@/settings/accounts/utils/isProtocolConfigured';
import {
  getConnectionImapSmtpCalDavSchema,
  getConnectionImapSmtpCalDavUpdateSchema,
} from '@/settings/accounts/validation-schemas/connectionImapSmtpCalDav';
import { isNonEmptyString } from '@sniptt/guards';
import { ACCOUNT_TYPES, type AccountType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';
import { useConnectedImapSmtpCaldavAccount } from './useConnectedImapSmtpCaldavAccount';

type UseConnectionFormProps = {
  isEditing?: boolean;
  connectedAccountId?: string;
};

type ConnectionFormSchema = ReturnType<
  typeof getConnectionImapSmtpCalDavSchema
>;

export type ConnectionFormValues = z.input<ConnectionFormSchema>;

export type ConnectionFormData = z.output<ConnectionFormSchema>;

type ProtocolFormValues = NonNullable<ConnectionFormValues[AccountType]>;

const DEFAULT_PROTOCOL_VALUES: Record<AccountType, ProtocolFormValues> = {
  IMAP: {
    host: '',
    port: 993,
    password: '',
    connectionSecurity: EmailConnectionSecurity.SSL_TLS,
  },
  SMTP: {
    host: '',
    username: '',
    port: 587,
    password: '',
    connectionSecurity: EmailConnectionSecurity.STARTTLS,
  },
  CALDAV: {
    host: '',
    port: 443,
    password: '',
    connectionSecurity: EmailConnectionSecurity.SSL_TLS,
  },
};

const getProtocolFormValues = (
  protocol: AccountType,
  savedParameters: ImapSmtpCaldavPublicConnectionParams | null | undefined,
): ProtocolFormValues => {
  const defaultValues = DEFAULT_PROTOCOL_VALUES[protocol];

  if (!isDefined(savedParameters)) {
    return defaultValues;
  }

  return {
    ...defaultValues,
    host: savedParameters.host,
    port: savedParameters.port,
    username: savedParameters.username ?? defaultValues.username,
    connectionSecurity:
      savedParameters.connectionSecurity ?? defaultValues.connectionSecurity,
  };
};

export const useImapSmtpCaldavConnectionForm = ({
  isEditing = false,
  connectedAccountId,
}: UseConnectionFormProps = {}) => {
  const navigate = useNavigateSettings();
  const { i18n } = useLingui();

  const connectionSchema = useMemo(
    () =>
      isEditing
        ? getConnectionImapSmtpCalDavUpdateSchema()
        : getConnectionImapSmtpCalDavSchema(),
    [
      isEditing,
      // oxlint-disable-next-line react-hooks/exhaustive-deps
      i18n.locale,
    ],
  );

  const formMethods = useForm<
    ConnectionFormValues,
    unknown,
    ConnectionFormData
  >({
    mode: 'onSubmit',
    resolver: zodResolver(connectionSchema),
    defaultValues: {
      name: '',
      handle: '',
      ...DEFAULT_PROTOCOL_VALUES,
    },
  });

  const { handleSubmit, formState, watch, reset } = formMethods;
  const { enqueueToast } = useToast();
  const { isSubmitting } = formState;

  const { connectedAccount, loading: accountLoading } =
    useConnectedImapSmtpCaldavAccount(
      isEditing ? connectedAccountId : undefined,
    );

  useEffect(() => {
    if (isDefined(connectedAccount)) {
      reset({
        name: connectedAccount.connectionParameters?.name || '',
        handle: connectedAccount.handle || '',
        IMAP: getProtocolFormValues(
          'IMAP',
          connectedAccount.connectionParameters?.IMAP,
        ),
        SMTP: getProtocolFormValues(
          'SMTP',
          connectedAccount.connectionParameters?.SMTP,
        ),
        CALDAV: getProtocolFormValues(
          'CALDAV',
          connectedAccount.connectionParameters?.CALDAV,
        ),
      });
    }
  }, [connectedAccount, reset]);

  const [saveConnection, { loading: saveLoading }] = useMutation(
    SaveImapSmtpCaldavAccountDocument,
  );

  const watchedValues = watch();

  const getConfiguredProtocols = useCallback(
    (
      values: ConnectionFormValues = watchedValues,
    ): (keyof ImapSmtpCaldavAccountInput)[] => {
      const isProtocolConfiguredCheckFunction = isEditing
        ? isProtocolConfiguredForUpdate
        : isProtocolConfigured;

      return ACCOUNT_TYPES.filter((protocol) => {
        const protocolConfig = values[protocol];
        return (
          isDefined(protocolConfig) &&
          isProtocolConfiguredCheckFunction(protocolConfig)
        );
      });
    },
    [watchedValues, isEditing],
  );

  const isValid = useMemo(() => {
    return (
      isNonEmptyString(watchedValues.handle?.trim()) &&
      getConfiguredProtocols().length > 0
    );
  }, [getConfiguredProtocols, watchedValues.handle]);

  const handleSave = useCallback(
    async (formValues: ConnectionFormData): Promise<void> => {
      const configuredProtocols = getConfiguredProtocols(formValues);

      if (configuredProtocols.length === 0) {
        throw new Error(t`At least one protocol must be configured`);
      }

      const connectionParameters: Partial<
        Record<keyof ImapSmtpCaldavAccountInput, ConnectionParametersInput>
      > = {};
      configuredProtocols.forEach((protocol) => {
        const protocolConfig = formValues[protocol];
        if (isDefined(protocolConfig) && isDefined(protocolConfig.port)) {
          const { password, port, ...withoutPasswordAndPort } = protocolConfig;
          const hasPassword = isNonEmptyString(password);

          connectionParameters[protocol] = hasPassword
            ? { ...withoutPasswordAndPort, port, password }
            : { ...withoutPasswordAndPort, port };
        }
      });

      try {
        const { data } = await saveConnection({
          variables: {
            ...(isEditing && connectedAccountId
              ? { id: connectedAccountId }
              : {}),
            handle: formValues.handle,
            connectionParameters: {
              ...connectionParameters,
              name: formValues.name,
            },
          },
        });
        if (!isDefined(data)) {
          return;
        }

        const successMessage = isEditing
          ? t`Connection successfully updated`
          : t`Connection successfully created`;

        enqueueToast({ status: 'success', children: successMessage });

        const { connectedAccountId: returnedConnectedAccountId } =
          data?.saveImapSmtpCaldavAccount ?? {};

        navigate(SettingsPath.AppPreferencesAccountConfiguration, {
          connectedAccountId: returnedConnectedAccountId,
        });
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));
      }
    },
    [
      getConfiguredProtocols,
      saveConnection,
      isEditing,
      connectedAccountId,
      enqueueToast,
      navigate,
    ],
  );

  const canSave = isValid && !isSubmitting;
  const loading = accountLoading || saveLoading;

  return {
    formMethods,
    handleSave,
    handleSubmit,
    canSave,
    isSubmitting,
    loading,
    connectedAccount,
  };
};
