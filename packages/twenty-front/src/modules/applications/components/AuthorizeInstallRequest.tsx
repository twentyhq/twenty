import { AuthorizeActionButtons } from '@/applications/components/AuthorizeActionButtons';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useMutation } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { InlineBanner, useToast } from 'twenty-ui/components/feedback';
import { IconHourglassHigh, IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  OAuthClientInstallRequestStatus,
  OAuthClientInstallRequestStatusDocument,
  RequestOAuthClientInstallDocument,
} from '~/generated-metadata/graphql';

const StyledNotice = styled.div`
  margin-top: ${themeCssVariables.spacing[6]};
`;

type AuthorizeInstallRequestProps = {
  appName: string;
  clientId: string;
  status: Exclude<
    OAuthClientInstallRequestStatus,
    OAuthClientInstallRequestStatus.NOT_NEEDED
  >;
  onCancel: () => void;
};

export const AuthorizeInstallRequest = ({
  appName,
  clientId,
  status,
  onCancel,
}: AuthorizeInstallRequestProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [requestInstall, { loading }] = useMutation(
    RequestOAuthClientInstallDocument,
    {
      variables: { clientId },
      refetchQueries: [OAuthClientInstallRequestStatusDocument],
      awaitRefetchQueries: true,
      onError: (error) => enqueueToast(getToastOptionsFromError({ error })),
    },
  );

  const messageByStatus = {
    [OAuthClientInstallRequestStatus.CAN_REQUEST]: t`Only apps installed by an admin can connect to this workspace. Ask an admin to install ${appName}.`,
    [OAuthClientInstallRequestStatus.PENDING]: t`Waiting for an admin to accept your request. Once they do, connect ${appName} again.`,
    [OAuthClientInstallRequestStatus.DECLINED]: t`An admin declined your request to connect ${appName}.`,
  };
  const isPending = status === OAuthClientInstallRequestStatus.PENDING;

  return (
    <>
      <StyledNotice role="status">
        <InlineBanner
          status="info"
          icon={
            isPending ? (
              <IconHourglassHigh aria-hidden="true" />
            ) : (
              <IconInfoCircle aria-hidden="true" />
            )
          }
        >
          <>{messageByStatus[status]}</>
        </InlineBanner>
      </StyledNotice>
      <AuthorizeActionButtons
        onCancel={onCancel}
        onAuthorize={
          status === OAuthClientInstallRequestStatus.CAN_REQUEST
            ? () => void requestInstall()
            : undefined
        }
        authorizeLabel={t`Ask an admin`}
        isLoading={loading}
      />
    </>
  );
};
