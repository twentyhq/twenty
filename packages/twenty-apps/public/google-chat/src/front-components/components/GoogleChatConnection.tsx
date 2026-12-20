import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import {
  enqueueSnackbar,
  openCommandConfirmationModal,
  useTranslate,
} from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Callout, Section } from 'twenty-ui/components';
import { Button } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { GOOGLE_CHAT_SETUP_GUIDE_URL } from 'src/constants/google-chat-setup-guide-url';
import { useGoogleChatConnection } from 'src/front-components/hooks/use-google-chat-connection';
import { GOOGLE_CHAT_CONNECT_COMMAND } from 'src/logic-functions/constants/google-chat-connect-command';

const StyledContent = styled.div`
  color: ${() => themeCssVariables.font.color.primary};
  display: flex;
  flex-direction: column;
  font-family: ${() => themeCssVariables.font.family};
  font-size: ${() => themeCssVariables.font.size.md};
  gap: ${() => themeCssVariables.spacing[4]};
`;

const StyledList = styled.ul`
  border: 1px solid ${() => themeCssVariables.border.color.medium};
  border-radius: ${() => themeCssVariables.border.radius.md};
  list-style: none;
  margin: 0;
  padding: 0;
`;

const StyledRow = styled.li`
  align-items: center;
  display: grid;
  gap: ${() => themeCssVariables.spacing[4]};
  grid-template-columns: minmax(0, 1fr) auto;
  min-height: ${() => themeCssVariables.spacing[8]};
  padding: ${() => themeCssVariables.spacing[2]}
    ${() => themeCssVariables.spacing[4]};

  & + & {
    border-top: 1px solid ${() => themeCssVariables.border.color.medium};
  }
`;

const StyledSecondaryText = styled.span`
  color: ${() => themeCssVariables.font.color.secondary};
`;

const StyledCode = styled.code`
  background: ${() => themeCssVariables.background.transparent.lighter};
  border-radius: ${() => themeCssVariables.border.radius.sm};
  padding: ${() => themeCssVariables.spacing[1]}
    ${() => themeCssVariables.spacing[2]};
  user-select: all;
`;

const GoogleChatConnectionContent = () => {
  const { t } = useTranslate();
  const {
    connectionStatus,
    canManage,
    isLoading,
    hasLoadError,
    connectCode,
    isCreatingConnectCode,
    disconnectingDomainId,
    createConnectCode,
    disconnectDomain,
  } = useGoogleChatConnection();

  const handleCreateConnectCode = async () => {
    if (!(await createConnectCode())) {
      enqueueSnackbar({
        message: t('Could not create a connect code. Please try again.'),
        variant: 'error',
      });
    }
  };

  const handleDisconnect = async ({
    domainId,
    organizationName,
  }: {
    domainId: string;
    organizationName: string;
  }) => {
    const confirmationResult = await openCommandConfirmationModal({
      title: t('Disconnect {name}', { name: organizationName }),
      subtitle: t(
        'Members of this organization will no longer reach this workspace from Google Chat. You can connect it again with a new code.',
      ),
      confirmButtonText: t('Disconnect'),
      confirmButtonAccent: 'danger',
    });

    if (confirmationResult !== 'confirm') {
      return;
    }

    const isDisconnected = await disconnectDomain(domainId);

    enqueueSnackbar(
      isDisconnected
        ? { message: t('Organization disconnected'), variant: 'success' }
        : {
            message: t(
              'Could not disconnect the organization. Please try again.',
            ),
            variant: 'error',
          },
    );
  };

  if (isLoading) {
    return <StyledSecondaryText>{t('Loading…')}</StyledSecondaryText>;
  }

  if (hasLoadError || !isDefined(connectionStatus)) {
    return (
      <Callout
        role="alert"
        status="error"
        title={t(
          'Could not load the Google Chat connection. Please try again.',
        )}
      />
    );
  }

  const endpointUrl = (
    <span>
      {t('Endpoint URL for the Google Chat app configuration:')}{' '}
      <StyledCode>{connectionStatus.endpointUrl}</StyledCode>
    </span>
  );

  if (!connectionStatus.isConfigured) {
    return (
      <StyledContent>
        <Callout
          status="warning"
          title={t('The Google Chat app is not configured on this server')}
          description={t(
            'A server admin has to set the Google Chat server variables first.',
          )}
          action={
            <Callout.Action
              href={GOOGLE_CHAT_SETUP_GUIDE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('Open the setup guide')}
            </Callout.Action>
          }
        />
        {endpointUrl}
      </StyledContent>
    );
  }

  const { connectedDomains } = connectionStatus;

  return (
    <StyledContent>
      {connectedDomains.length === 0 ? (
        <StyledSecondaryText>
          {t('No Google Workspace organization is connected yet.')}
        </StyledSecondaryText>
      ) : (
        <StyledList>
          {connectedDomains.map((connectedDomain) => {
            const { connectedByEmail } = connectedDomain;
            const emailDomain = isNonEmptyString(connectedByEmail)
              ? connectedByEmail.split('@').pop()
              : undefined;
            const organizationShortName = isNonEmptyString(emailDomain)
              ? emailDomain
              : t('Organization {domainId}', {
                  domainId: connectedDomain.domainId,
                });
            const organizationName =
              isNonEmptyString(connectedByEmail) &&
              isNonEmptyString(emailDomain)
                ? t('{emailDomain}, connected by {email}', {
                    emailDomain,
                    email: connectedByEmail,
                  })
                : organizationShortName;

            return (
              <StyledRow key={connectedDomain.domainId}>
                <OverflowingTextWithTooltip text={organizationName} />
                {canManage && (
                  <Button
                    type="button"
                    variant="outline"
                    color="danger"
                    size="sm"
                    aria-label={t('Disconnect {name}', {
                      name: organizationName,
                    })}
                    loading={disconnectingDomainId === connectedDomain.domainId}
                    disabled={isDefined(disconnectingDomainId)}
                    onClick={() =>
                      handleDisconnect({
                        domainId: connectedDomain.domainId,
                        organizationName: organizationShortName,
                      })
                    }
                  >
                    {t('Disconnect')}
                  </Button>
                )}
              </StyledRow>
            );
          })}
        </StyledList>
      )}
      {isNonEmptyString(connectCode) && (
        <Callout
          status="info"
          title={t('Send this message to the Twenty app in Google Chat')}
          description={t(
            'In a direct message with the app, within 15 minutes: {message}',
            { message: `${GOOGLE_CHAT_CONNECT_COMMAND} ${connectCode}` },
          )}
        />
      )}
      {canManage && (
        <span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={isCreatingConnectCode}
            onClick={handleCreateConnectCode}
          >
            {isNonEmptyString(connectCode)
              ? t('Create a new connect code')
              : t('Create a connect code')}
          </Button>
        </span>
      )}
      {canManage && endpointUrl}
    </StyledContent>
  );
};

export const GoogleChatConnection = () => {
  const { t } = useTranslate();

  return (
    <Section.Root>
      <Section.Header
        title={t('Google Workspace organizations')}
        description={t(
          'Members of a connected organization can message the Twenty app in Google Chat. To connect one, create a code here and send it to the app from an account of that organization.',
        )}
      />
      <GoogleChatConnectionContent />
    </Section.Root>
  );
};
