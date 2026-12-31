import { type ApolloCache } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { buildTriggerSettingsInput } from '@/triggers/utils/buildTriggerSettingsInput';
import {
  CreateTriggerDocument,
  DeleteTriggerDocument,
  FindTriggersOfTargetDocument,
  UpdateTriggerDocument,
} from '~/generated-metadata/graphql';

const evictLogicFunctionTriggerTypes = ({
  cache,
  trigger,
}: {
  cache: ApolloCache;
  trigger: Pick<Trigger, 'logicFunctionId'> | undefined;
}) => {
  if (!isDefined(trigger?.logicFunctionId)) {
    return;
  }

  cache.evict({
    id: cache.identify({
      __typename: 'LogicFunction',
      id: trigger.logicFunctionId,
    }),
    fieldName: 'triggerTypes',
  });
};

export const usePersistTrigger = () => {
  const { enqueueToast } = useToast();

  const listMutationOptions = {
    awaitRefetchQueries: true,
    refetchQueries: [FindTriggersOfTargetDocument],
  };

  const [createTriggerMutation, { loading: isCreating }] = useMutation(
    CreateTriggerDocument,
    {
      ...listMutationOptions,
      update: (cache, { data }) =>
        evictLogicFunctionTriggerTypes({ cache, trigger: data?.createTrigger }),
    },
  );
  const [updateTriggerMutation] = useMutation(UpdateTriggerDocument);
  const [deleteTriggerMutation, { loading: isDeleting }] = useMutation(
    DeleteTriggerDocument,
    {
      ...listMutationOptions,
      update: (cache, { data }) =>
        evictLogicFunctionTriggerTypes({ cache, trigger: data?.deleteTrigger }),
    },
  );

  const toastOnError = async <TResult>(
    mutate: () => Promise<TResult>,
  ): Promise<TResult | undefined> => {
    try {
      return await mutate();
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const createTrigger = async ({
    targetId,
    type,
    settings,
  }: Pick<Trigger, 'type' | 'settings'> & {
    targetId: TriggerTargetId;
  }): Promise<Trigger | undefined> => {
    const result = await toastOnError(() =>
      createTriggerMutation({
        variables: {
          input: {
            ...targetId,
            type,
            settings: buildTriggerSettingsInput(settings),
          },
        },
      }),
    );

    return result?.data?.createTrigger;
  };

  const updateTriggerSettings = async ({
    id,
    settings,
  }: {
    id: string;
    settings: TriggerSettings;
  }): Promise<void> => {
    await toastOnError(() =>
      updateTriggerMutation({
        variables: {
          input: {
            id,
            update: { settings: buildTriggerSettingsInput(settings) },
          },
        },
      }),
    );
  };

  const updateTriggerIsActive = async ({
    id,
    isActive,
  }: Pick<Trigger, 'id' | 'isActive'>): Promise<void> => {
    await toastOnError(() =>
      updateTriggerMutation({
        variables: { input: { id, update: { isActive } } },
      }),
    );
  };

  const deleteTrigger = async (id: string): Promise<void> => {
    await toastOnError(() =>
      deleteTriggerMutation({ variables: { input: { id } } }),
    );
  };

  return {
    createTrigger,
    updateTriggerSettings,
    updateTriggerIsActive,
    deleteTrigger,
    isPersistingTriggerList: isCreating || isDeleting,
  };
};
