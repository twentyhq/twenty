import { useMutation, useQuery } from '@apollo/client/react';
import { useToast } from 'twenty-ui/components/feedback';
import {
  FindManyTimelineActivityTypesDocument,
  ResetTimelineActivityTypeDocument,
  UpdateTimelineActivityTypeIsActiveDocument,
} from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

export const useApplicationTimelineActivityTypes = (applicationId: string) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { data, loading } = useQuery(FindManyTimelineActivityTypesDocument);

  const [updateTimelineActivityType, { loading: isUpdating }] = useMutation(
    UpdateTimelineActivityTypeIsActiveDocument,
  );
  const [resetTimelineActivityType, { loading: isResetting }] = useMutation(
    ResetTimelineActivityTypeDocument,
  );

  const runTimelineActivityTypeMutation = async ({
    errorMessage,
    mutation,
  }: {
    errorMessage: string;
    mutation: () => Promise<unknown>;
  }) => {
    try {
      await mutation();
    } catch {
      enqueueToast({ status: 'error', children: errorMessage });
    }
  };

  const setTimelineActivityTypeIsActive = ({
    id,
    isActive,
  }: {
    id: string;
    isActive: boolean;
  }) =>
    runTimelineActivityTypeMutation({
      errorMessage: t`Failed to update the timeline activity type.`,
      mutation: () =>
        updateTimelineActivityType({
          variables: { input: { id, isActive } },
          optimisticResponse: {
            updateTimelineActivityType: {
              __typename: 'TimelineActivityType',
              id,
              isActive,
            },
          },
        }),
    });

  const resetTimelineActivityTypeToDefault = (id: string) => {
    return runTimelineActivityTypeMutation({
      errorMessage: t`Failed to reset the timeline activity type.`,
      mutation: () =>
        resetTimelineActivityType({
          variables: { id },
        }),
    });
  };

  return {
    timelineActivityTypes: (data?.timelineActivityTypes ?? []).filter(
      (timelineActivityType) =>
        timelineActivityType.applicationId === applicationId,
    ),
    loading,
    isMutating: isUpdating || isResetting,
    resetTimelineActivityTypeToDefault,
    setTimelineActivityTypeIsActive,
  };
};
