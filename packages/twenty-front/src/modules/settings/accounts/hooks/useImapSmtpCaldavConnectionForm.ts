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
  SaveImapSmtpCaldavAccountDocument,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

import { type ImapSmtpCaldavAccountInput } from '@/accounts/types/ImapSmtpCaldavAccountInput';
import { DEFAULT_PROTOCOL_FORM_VALUES } from '@/settings/accounts/constants/DefaultProtocolFormValues';
import { type ConnectionFormData } from '@/settings/accounts/types/ConnectionFormData';
import { type ConnectionFormValues } from '@/settings/accounts/types/ConnectionFormValues';
import { getProtocolFormValues } from '@/settings/accounts/utils/getProtocolFormValues';
import {
  isProtocolConfigured,
  isProtocolConfiguredForUpdate,
} from '@/settings/accounts/utils/isProtocolConfigured';
import {
  getConnectionImapSmtpCalDavSchema,
  getConnectionImapSmtpCalDavUpdateSchema,
} from '@/settings/accounts/validation-schemas/connectionImapSmtpCalDav';
import { isNonEmptyString } from '@sniptt/guards';
import { ACCOUNT_TYPES } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { useConnectedImapSmtpCaldavAccount } from './useConnectedImapSmtpCaldavAccount';

type UseConnectionFormProps = {
  isEditing?: boolean;
  connectedAccountId?: string;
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
      ...DEFAULT_PROTOCOL_FORM_VALUES,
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
        IMAP: getProtocolFormValues({
          protocol: 'IMAP',
          savedParameters: connectedAccount.connectionParameters?.IMAP,
        }),
        SMTP: getProtocolFormValues({
          protocol: 'SMTP',
          savedParameters: connectedAccount.connectionParameters?.SMTP,
        }),
        CALDAV: getProtocolFormValues({
          protocol: 'CALDAV',
          savedParameters: connectedAccount.connectionParameters?.CALDAV,
        }),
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
        if (isDefined(protocolConfig)) {
          if (!isDefined(protocolConfig.port)) {
            throw new Error(
              doNotTranslate(`${protocol} is configured without a port`),
            );
          }

          const { password, ...withoutPassword } = protocolConfig;
          const hasPassword = isNonEmptyString(password);

          connectionParameters[protocol] = hasPassword
            ? { ...withoutPassword, port: protocolConfig.port, password }
            : { ...withoutPassword, port: protocolConfig.port };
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
