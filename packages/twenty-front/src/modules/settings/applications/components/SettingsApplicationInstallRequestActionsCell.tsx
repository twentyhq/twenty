import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { type SettingsApplicationInstallRequest } from '@/settings/applications/types/SettingsApplicationInstallRequest';
import { useMutation } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  AcceptOAuthClientInstallRequestDocument,
  DeclineOAuthClientInstallRequestDocument,
  PendingOAuthClientInstallRequestsDocument,
} from '~/generated-metadata/graphql';

const StyledActions = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

export const SettingsApplicationInstallRequestActionsCell = ({
  item: { id, applicationRegistration },
}: {
  item: Pick<
    SettingsApplicationInstallRequest,
    'id' | 'applicationRegistration'
  >;
}) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const appName = applicationRegistration.name;

  const mutationOptions = {
    variables: { id },
    refetchQueries: [PendingOAuthClientInstallRequestsDocument],
    awaitRefetchQueries: true,
    onError: (error: Error) =>
      enqueueToast(getToastOptionsFromError({ error })),
  };
  const [acceptRequest, { loading: isAccepting }] = useMutation(
    AcceptOAuthClientInstallRequestDocument,
    {
      ...mutationOptions,
      onCompleted: () =>
        enqueueToast({
          status: 'success',
          children: t`${appName} installed`,
        }),
    },
  );
  const [declineRequest, { loading: isDeclining }] = useMutation(
    DeclineOAuthClientInstallRequestDocument,
    {
      ...mutationOptions,
      onCompleted: () =>
        enqueueToast({
          status: 'success',
          children: t`Request to connect ${appName} declined`,
        }),
    },
  );
  const isLoading = isAccepting || isDeclining;

  return (
    <StyledActions>
      <Button
        size="sm"
        variant="ghost"
        disabled={isLoading}
        onClick={() => void declineRequest()}
      >{t`Decline`}</Button>
      <Button
        size="sm"
        variant="outline"
        disabled={isLoading}
        onClick={() => void acceptRequest()}
      >{t`Accept`}</Button>
    </StyledActions>
  );
};
