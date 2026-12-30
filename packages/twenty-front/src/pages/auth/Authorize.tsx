import { StyledAuthContent } from '@/auth/components/StyledAuthContent';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Key } from 'ts-key-enum';
import { getKnownOAuthClientLogoUrl } from 'twenty-shared/application';
import { AppPath } from 'twenty-shared/types';

import { AppConnectionHeader } from '@/applications/components/AppConnectionHeader';
import { AuthorizeActionButtons } from '@/applications/components/AuthorizeActionButtons';
import { AuthorizeClientIdentityNotice } from '@/applications/components/AuthorizeClientIdentityNotice';
import { AuthorizeInstallRequest } from '@/applications/components/AuthorizeInstallRequest';
import { OAUTH_SCOPE_LABELS } from '@/applications/constants/OAuthScopeLabels';
import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useRedirect } from '@/domain-manager/hooks/useRedirect';
import { useGlobalHotkeys } from '@/ui/utilities/hotkey/hooks/useGlobalHotkeys';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { Trans, useLingui } from '@lingui/react/macro';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  getUrlSafely,
  isDefined,
  validateRedirectUri,
} from 'twenty-shared/utils';
import {
  type IconComponent,
  IconDatabase,
  IconUserCircle,
} from 'twenty-ui/icon';
import { Heading } from 'twenty-ui/primitives/typography';
import {
  useTheme,
  useThemeColorScheme,
  themeCssVariables,
} from 'twenty-ui/theme';
import {
  AuthorizeAppDocument,
  FindApplicationRegistrationByClientIdDocument,
  OAuthClientInstallRequestStatus,
  OAuthClientInstallRequestStatusDocument,
} from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { getErrorMessageFromApolloError } from '~/utils/get-error-message-from-apollo-error.util';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledCardWrapper = styled.div`
  --oauth-modal-content-max-width: calc(
    ${themeCssVariables.modal.size.md.width} + ${themeCssVariables.spacing[32]}
  );

  background-color: ${themeCssVariables.background.primary};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  display: flex;
  flex-direction: column;
  max-width: min(
    100%,
    calc(
      var(--oauth-modal-content-max-width) + ${themeCssVariables.spacing[20]}
    )
  );
  overflow: hidden;
  width: fit-content;
`;

const StyledHeader = styled.div`
  align-items: center;
  background-image: url('/images/integrations/oauth-modal-header.png');
  background-position: center;
  background-size: cover;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[30]};
  justify-content: center;
  width: 100%;
`;

const StyledOAuthTitle = styled(Heading)`
  max-width: min(100%, var(--oauth-modal-content-max-width));
  padding-bottom: ${themeCssVariables.spacing[1]};
  text-wrap: balance;
  width: max-content;
`;

const StyledPermissionSection = styled.div`
  display: flex;
  flex-direction: column;
  margin-top: ${themeCssVariables.spacing[6]};
  width: 100%;
`;

const StyledPermissionIntro = styled.p`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  margin: 0;
  padding: 0 0 ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[1]};
`;

const StyledScopeList = styled.ul`
  display: flex;
  flex-direction: column;
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
`;

const StyledScopeItem = styled.li`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  padding-left: ${themeCssVariables.spacing[2]};

  & + & {
    border-top: 1px solid ${themeCssVariables.border.color.light};
    margin-top: ${themeCssVariables.spacing[3]};
    padding-top: ${themeCssVariables.spacing[3]};
  }

  span {
    min-width: 0;
  }
`;

const StyledScopeIcon = styled.div`
  align-items: center;
  color: ${themeCssVariables.accent.accent9};
  display: flex;
  flex-shrink: 0;
  justify-content: center;
`;

const StyledRedirectNotice = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  margin: ${themeCssVariables.spacing[6]} 0 0;
  overflow-wrap: anywhere;
  padding-left: ${themeCssVariables.spacing[1]};
`;

const StyledRedirectHost = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledErrorText = styled.div`
  color: ${themeCssVariables.color.red};
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: ${themeCssVariables.spacing[4]};
  text-align: center;
  width: 100%;
`;

const OAUTH_SCOPE_ICONS: { [scope: string]: IconComponent | undefined } = {
  api: IconDatabase,
  profile: IconUserCircle,
};

export const Authorize = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const colorScheme = useThemeColorScheme();
  const navigate = useNavigateApp();
  const [searchParam] = useSearchParams();
  const { redirect } = useRedirect();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  // Support both camelCase (legacy) and standard OAuth snake_case params
  const clientId = searchParam.get('client_id') ?? searchParam.get('clientId');
  const codeChallenge =
    searchParam.get('code_challenge') ?? searchParam.get('codeChallenge');
  const redirectUrl =
    searchParam.get('redirect_uri') ?? searchParam.get('redirectUrl');
  const state = searchParam.get('state');
  const issuer = searchParam.get('iss');
  const resource = searchParam.get('resource');

  const {
    data,
    loading,
    error: queryError,
  } = useQuery(FindApplicationRegistrationByClientIdDocument, {
    variables: { clientId: clientId ?? '' },
    skip: !isDefined(clientId),
  });

  const isLogged = useIsLogged();
  const {
    data: installRequestData,
    loading: isInstallRequestLoading,
    error: installRequestError,
  } = useQuery(OAuthClientInstallRequestStatusDocument, {
    variables: { clientId: clientId ?? '' },
    skip: !isDefined(clientId) || !isLogged,
    fetchPolicy: 'network-only',
  });
  const installRequestStatus =
    installRequestData?.oAuthClientInstallRequestStatus ??
    OAuthClientInstallRequestStatus.NOT_NEEDED;
  const canAuthorize =
    !isInstallRequestLoading &&
    !isDefined(installRequestError) &&
    installRequestStatus === OAuthClientInstallRequestStatus.NOT_NEEDED;

  const applicationRegistration = data?.findApplicationRegistrationByClientId;
  const [authorizeApp] = useMutation(AuthorizeAppDocument);
  const [authorizeError, setAuthorizeError] = useState<string | null>(null);
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  const shouldRedirectToNotFound =
    !isDefined(clientId) ||
    !isDefined(redirectUrl) ||
    (!loading && !isDefined(queryError) && !isDefined(applicationRegistration));

  useEffect(() => {
    if (shouldRedirectToNotFound) {
      navigate(AppPath.NotFound);
    }
  }, [shouldRedirectToNotFound, navigate]);

  const appendThemeToUrl = (urlString: string) => {
    try {
      const url = new URL(urlString);

      url.searchParams.set('theme', colorScheme);

      return url.toString();
    } catch {
      return urlString;
    }
  };

  const handleAuthorize = () => {
    if (isDefined(clientId) && isDefined(redirectUrl)) {
      setIsAuthorizing(true);
      setAuthorizeError(null);

      authorizeApp({
        variables: {
          clientId,
          codeChallenge: codeChallenge ?? undefined,
          redirectUrl,
          state: state ?? undefined,
          issuer: issuer ?? undefined,
          resource: resource ?? undefined,
        },
        onCompleted: (responseData) => {
          const redirectUrlWithTheme = appendThemeToUrl(
            responseData.authorizeApp.redirectUrl,
          );

          if (!validateRedirectUri(redirectUrlWithTheme).valid) {
            setIsAuthorizing(false);
            setAuthorizeError(t`Authorization failed. Please try again.`);

            return;
          }

          redirect(redirectUrlWithTheme);
        },
        onError: (error) => {
          setIsAuthorizing(false);
          setAuthorizeError(getErrorMessageFromApolloError(error));
        },
      });
    }
  };

  useGlobalHotkeys({
    keys: [Key.Enter],
    callback: (keyboardEvent) => {
      if (
        keyboardEvent.target instanceof HTMLButtonElement ||
        loading ||
        !canAuthorize ||
        isAuthorizing ||
        !isDefined(applicationRegistration)
      ) {
        return;
      }

      handleAuthorize();
    },
    containsModifier: false,
    dependencies: [
      loading,
      canAuthorize,
      isAuthorizing,
      applicationRegistration,
      clientId,
      redirectUrl,
    ],
    options: {
      preventDefault: false,
    },
  });

  if (isDefined(queryError) || isDefined(installRequestError)) {
    return (
      <StyledAuthContent>
        <StyledCardWrapper>
          <StyledAuthContent
            style={{ alignItems: 'stretch', justifyContent: 'flex-start' }}
          >
            <StyledOAuthTitle level={2} size="lg">
              <Trans>Something went wrong</Trans>
            </StyledOAuthTitle>
            <StyledErrorText>
              {t`Unable to load application details. Please try again later.`}
            </StyledErrorText>
          </StyledAuthContent>
        </StyledCardWrapper>
      </StyledAuthContent>
    );
  }

  if (
    loading ||
    isInstallRequestLoading ||
    !applicationRegistration ||
    !isDefined(clientId) ||
    !isDefined(redirectUrl)
  ) {
    return null;
  }

  const appName = applicationRegistration.name;
  const requestedScopes: string[] = applicationRegistration.oAuthScopes ?? [];
  const redirectHost = getUrlSafely(redirectUrl)?.host;
  const appLogoUrl =
    applicationRegistration.logoUrl ?? getKnownOAuthClientLogoUrl(redirectUrl);
  const workspaceName = currentWorkspace?.displayName;

  return (
    <StyledAuthContent>
      <StyledCardWrapper>
        <StyledHeader>
          <AppConnectionHeader
            appLogoUrl={appLogoUrl}
            appName={appName}
            workspaceLogoUrl={getAbsoluteImageUrl(currentWorkspace?.logo)}
            workspaceName={workspaceName}
          />
        </StyledHeader>
        <StyledAuthContent
          style={{ alignItems: 'stretch', justifyContent: 'flex-start' }}
        >
          <StyledOAuthTitle level={2} size="lg">
            {isNonEmptyString(workspaceName) ? (
              <Trans>
                Connect {appName} to {workspaceName}
              </Trans>
            ) : (
              <Trans>Connect {appName} to your account</Trans>
            )}
          </StyledOAuthTitle>
          <AuthorizeClientIdentityNotice
            appName={appName}
            isVerified={applicationRegistration.isVerified}
            isClaimingVerifiedClientName={
              applicationRegistration.isClaimingVerifiedClientName
            }
          />
          {requestedScopes.length > 0 && (
            <StyledPermissionSection>
              <StyledPermissionIntro>
                <Trans>{appName} would like to:</Trans>
              </StyledPermissionIntro>
              <StyledScopeList>
                {requestedScopes.map((scope) => {
                  const ScopeIcon = OAUTH_SCOPE_ICONS[scope] ?? IconDatabase;

                  return (
                    <StyledScopeItem key={scope}>
                      <StyledScopeIcon>
                        <ScopeIcon
                          size={theme.icon.size.md}
                          stroke={theme.icon.stroke.sm}
                        />
                      </StyledScopeIcon>
                      <span>
                        {isDefined(OAUTH_SCOPE_LABELS[scope])
                          ? t(OAUTH_SCOPE_LABELS[scope])
                          : scope}
                      </span>
                    </StyledScopeItem>
                  );
                })}
              </StyledScopeList>
            </StyledPermissionSection>
          )}
          {canAuthorize && isNonEmptyString(redirectHost) && (
            <StyledRedirectNotice>
              <Trans>
                After you connect, you will be redirected to{' '}
                <StyledRedirectHost>{redirectHost}</StyledRedirectHost>
              </Trans>
            </StyledRedirectNotice>
          )}
          {authorizeError && (
            <StyledErrorText>{authorizeError}</StyledErrorText>
          )}
          {installRequestStatus ===
            OAuthClientInstallRequestStatus.NOT_NEEDED && (
            <AuthorizeActionButtons
              onCancel={() => navigate(AppPath.Index)}
              onAuthorize={handleAuthorize}
              isLoading={isAuthorizing}
            />
          )}
          {installRequestStatus !==
            OAuthClientInstallRequestStatus.NOT_NEEDED && (
            <AuthorizeInstallRequest
              appName={appName}
              clientId={clientId}
              status={installRequestStatus}
              onCancel={() => navigate(AppPath.Index)}
            />
          )}
        </StyledAuthContent>
      </StyledCardWrapper>
    </StyledAuthContent>
  );
};
