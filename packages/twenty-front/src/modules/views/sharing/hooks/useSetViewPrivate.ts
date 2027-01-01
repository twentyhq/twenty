import { useMutation } from '@apollo/client/react';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { UpdateViewDocument } from '~/generated-metadata/graphql';

export const useSetViewPrivate = (viewId: string) => {
  const { enqueueToast } = useToast();
  const [updateView, { loading: isSaving }] = useMutation(UpdateViewDocument);

  const setPrivate = async (isPrivate: boolean) => {
    try {
      const { data } = await updateView({
        variables: { id: viewId, input: { isPrivate } },
      });

      return data?.updateView;
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));

      return undefined;
    }
  };

  return { setPrivate, isSaving };
};
