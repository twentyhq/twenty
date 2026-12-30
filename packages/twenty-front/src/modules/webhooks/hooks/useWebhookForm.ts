import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { WebhookFormMode } from '@/webhooks/constants/WebhookFormMode';
import { addEmptyOperationIfNecessary } from '@/webhooks/utils/addEmptyOperationIfNecessary';
import { createWebhookInput } from '@/webhooks/utils/createWebhookInput';
import { getWebhookAssignableRoles } from '@/webhooks/utils/getWebhookAssignableRoles';
import { parseOperationsFromStrings } from '@/webhooks/utils/parseOperationsFromStrings';
import {
  getWebhookFormSchema,
  type WebhookFormValues,
} from '@/webhooks/validation-schemas/webhookFormSchema';
import { useMutation, useQuery } from '@apollo/client/react';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import {
  CreateWebhookDocument,
  GetWebhookDocument,
  GetWebhookRolesDocument,
  PermissionFlagType,
  UpdateWebhookDocument,
} from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { useLingui } from '@lingui/react/macro';

type UseWebhookFormProps = {
  webhookId?: string;
  mode: WebhookFormMode;
};

const DEFAULT_FORM_VALUES: WebhookFormValues = {
  targetUrl: '',
  description: '',
  operations: addEmptyOperationIfNecessary([{ object: '*', action: '*' }]),
  secret: '',
  roleId: '',
};

export const useWebhookForm = ({ webhookId, mode }: UseWebhookFormProps) => {
  const { t } = useLingui();
  const navigate = useNavigateApp();
  const { enqueueToast } = useToast();

  const isCreationMode = mode === WebhookFormMode.Create;

  const [createWebhook] = useMutation(CreateWebhookDocument);
  const [updateWebhook] = useMutation(UpdateWebhookDocument);

  const formConfig = useForm<WebhookFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(getWebhookFormSchema()),
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const {
    loading,
    error,
    data: webhookData,
  } = useQuery(GetWebhookDocument, {
    skip: isCreationMode || !webhookId,
    variables: {
      id: webhookId || '',
    },
  });

  // Without the Roles permission the form is read-only and only shows the role the webhook has
  const canListRoles = useHasPermissionFlag(PermissionFlagType.ROLES);
  const {
    data: rolesData,
    loading: rolesLoading,
    error: rolesError,
  } = useQuery(GetWebhookRolesDocument, { skip: !canListRoles });
  const currentRole = webhookData?.webhook?.role;
  const currentRoles = isDefined(currentRole) ? [currentRole] : [];
  const roles = canListRoles
    ? getWebhookAssignableRoles(rolesData?.getRoles ?? [])
    : currentRoles;

  useEffect(() => {
    if (webhookData) {
      const webhook = webhookData.webhook;
      if (!webhook) {
        return;
      }

      const baseOperations = webhook?.operations?.length
        ? parseOperationsFromStrings(webhook.operations)
        : [];
      const operations = addEmptyOperationIfNecessary(baseOperations);

      formConfig.reset({
        targetUrl: webhook.targetUrl || '',
        description: webhook.description || '',
        operations,
        secret: webhook.secret || '',
        roleId: webhook.role?.id ?? '',
      });
    }
  }, [webhookData, formConfig]);

  const { isDirty, isValid, isSubmitting } = formConfig.formState;
  const canSave = isCreationMode
    ? isValid && !isSubmitting
    : isDirty && isValid && !isSubmitting;

  const handleCreate = async (formValues: WebhookFormValues) => {
    try {
      const input = createWebhookInput(formValues);
      const { data } = await createWebhook({ variables: { input } });
      const createdWebhook = data?.createWebhook;

      const targetUrl = createdWebhook?.targetUrl
        ? `${createdWebhook?.targetUrl}`
        : '';

      enqueueToast({
        status: 'success',
        children: t`Webhook ${targetUrl} created successfully`,
      });

      if (isDefined(createdWebhook)) {
        navigate(AppPath.WebhookShowPage, { webhookId: createdWebhook.id });
      } else {
        navigate(AppPath.WebhookIndexPage);
      }
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const handleUpdate = async (formValues: WebhookFormValues) => {
    if (!webhookId) {
      enqueueToast({
        status: 'error',
        children: t`Webhook ID is required for updates`,
      });
      return;
    }

    try {
      const { data } = await updateWebhook({
        variables: {
          input: { id: webhookId, update: createWebhookInput(formValues) },
        },
      });
      const updatedWebhook = data?.updateWebhook;

      formConfig.reset(formValues);

      const targetUrl = updatedWebhook?.targetUrl
        ? `${updatedWebhook.targetUrl}`
        : '';

      enqueueToast({
        status: 'success',
        children: t`Webhook ${targetUrl} updated successfully`,
      });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const handleSave = isCreationMode ? handleCreate : handleUpdate;

  const updateOperation = ({
    index,
    field,
    value,
  }: {
    index: number;
    field: 'object' | 'action';
    value: string | null;
  }) => {
    const currentOperations = formConfig.getValues('operations');
    const newOperations = [...currentOperations];

    newOperations[index] = {
      ...newOperations[index],
      [field]: value,
    };

    formConfig.setValue(
      'operations',
      addEmptyOperationIfNecessary(newOperations),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const removeOperation = (index: number) => {
    const currentOperations = formConfig.getValues('operations');
    const newOperations = currentOperations.filter((_, i) => i !== index);

    formConfig.setValue(
      'operations',
      addEmptyOperationIfNecessary(newOperations),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  return {
    formConfig,
    loading: loading || rolesLoading,
    roles,
    canSave,
    handleSave,
    updateOperation,
    removeOperation,
    isCreationMode,
    error: error ?? rolesError,
    isNotFound: isDefined(webhookData) && !isDefined(webhookData.webhook),
  };
};
