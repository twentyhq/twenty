import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { enqueueSnackbar, useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Section } from 'twenty-ui/components';
import { Button } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { useRemoveGoogleChatUserLink } from 'src/front-components/hooks/use-remove-google-chat-user-link';
import { useGoogleChatUserLinks } from 'src/front-components/hooks/use-google-chat-user-links';
import { type GoogleChatUserLinkRecord } from 'src/front-components/types/google-chat-user-link-record.type';

const StyledList = styled.ul`
  border: 1px solid ${() => themeCssVariables.border.color.medium};
  border-radius: ${() => themeCssVariables.border.radius.md};
  color: ${() => themeCssVariables.font.color.primary};
  font-family: ${() => themeCssVariables.font.family};
  list-style: none;
  margin: 0;
  padding: 0;
`;

const StyledRow = styled.li`
  align-items: center;
  display: grid;
  font-size: ${() => themeCssVariables.font.size.md};
  gap: ${() => themeCssVariables.spacing[4]};
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) auto;
  min-height: ${() => themeCssVariables.spacing[8]};
  padding: ${() => themeCssVariables.spacing[2]}
    ${() => themeCssVariables.spacing[4]};

  & + & {
    border-top: 1px solid ${() => themeCssVariables.border.color.medium};
  }
`;

const StyledSecondaryText = styled.span`
  color: ${() => themeCssVariables.font.color.secondary};
  font-family: ${() => themeCssVariables.font.family};
`;

const GoogleChatUserLinksContent = () => {
  const { t } = useTranslate();
  const {
    googleChatUserLinks,
    isLoading,
    hasLoadError,
    canRemove,
    dropGoogleChatUserLink,
  } = useGoogleChatUserLinks();
  const { removeGoogleChatUserLink, removingLinkId } =
    useRemoveGoogleChatUserLink();

  const handleRemove = async (googleChatUserLink: GoogleChatUserLinkRecord) => {
    const isRemoved = await removeGoogleChatUserLink(googleChatUserLink.id);

    if (!isRemoved) {
      enqueueSnackbar({
        message: t('Could not unlink the account. Please try again.'),
        variant: 'error',
      });

      return;
    }

    dropGoogleChatUserLink(googleChatUserLink.id);
    enqueueSnackbar({ message: t('Account unlinked'), variant: 'success' });
  };

  if (isLoading) {
    return <StyledSecondaryText>{t('Loading…')}</StyledSecondaryText>;
  }

  if (hasLoadError) {
    return (
      <p role="alert">
        {t('Could not load linked Google Chat accounts. Please try again.')}
      </p>
    );
  }

  if (googleChatUserLinks.length === 0) {
    return (
      <StyledSecondaryText>
        {t('No Google Chat account is linked yet.')}
      </StyledSecondaryText>
    );
  }

  return (
    <StyledList>
      {googleChatUserLinks.map((googleChatUserLink) => {
        const accountName = isNonEmptyString(googleChatUserLink.name)
          ? googleChatUserLink.name
          : t('Unnamed Google Chat account');

        return (
          <StyledRow key={googleChatUserLink.id}>
            <OverflowingTextWithTooltip text={accountName} />
            <StyledSecondaryText>
              {googleChatUserLink.email}
            </StyledSecondaryText>
            <OverflowingTextWithTooltip
              text={
                isNonEmptyString(googleChatUserLink.workspaceMemberName)
                  ? googleChatUserLink.workspaceMemberName
                  : t('No workspace member')
              }
            />
            <span>
              {canRemove(googleChatUserLink) && (
                <Button
                  variant="ghost"
                  color="danger"
                  size="sm"
                  aria-label={t('Unlink {name}', { name: accountName })}
                  loading={removingLinkId === googleChatUserLink.id}
                  disabled={isDefined(removingLinkId)}
                  onClick={() => handleRemove(googleChatUserLink)}
                >
                  {t('Unlink')}
                </Button>
              )}
            </span>
          </StyledRow>
        );
      })}
    </StyledList>
  );
};

export const GoogleChatUserLinksList = () => {
  const { t } = useTranslate();

  return (
    <Section.Root>
      <Section.Header
        title={t('Linked Google Chat accounts')}
        description={t(
          'An account is linked on its first message, to the member with the same email. Members can unlink their own account, and members with the roles permission can unlink any account. An account whose email still matches a member is linked again on its next message.',
        )}
      />
      <GoogleChatUserLinksContent />
    </Section.Root>
  );
};
