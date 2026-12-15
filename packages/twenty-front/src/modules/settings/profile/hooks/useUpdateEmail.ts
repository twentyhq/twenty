import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { currentUserState } from '@/auth/states/currentUserState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useMutation } from '@apollo/client/react';
import { useToast } from 'twenty-ui/components/feedback';
import { UpdateUserEmailDocument } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

export const useUpdateEmail = () => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();

  const currentUser = useAtomStateValue(currentUserState);

  const [updateUserEmail] = useMutation(UpdateUserEmailDocument);

  const handleUpdate = async ({
    email,
    otp,
  }: {
    email: string;
    otp?: string;
  }) => {
    if (!currentUser) {
      return;
    }

    try {
      await updateUserEmail({
        variables: {
          newEmail: email,
          otp,
        },
      });

      enqueueToast({
        status: 'info',
        children: t`Check your inbox to verify your new email address.`,
      });
    } catch (error) {
      if (CombinedGraphQLErrors.is(error)) {
        enqueueToast(getToastOptionsFromError({ error }));
      }
    }
  };

  return {
    updateEmail: handleUpdate,
  };
};
