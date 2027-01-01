import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { MainButton } from 'twenty-ui/components/input';
import { themeCssVariables } from 'twenty-ui/theme';

type AuthorizeActionButtonsProps = {
  onAuthorize?: () => void;
  authorizeLabel?: string;
  onCancel: () => void;
  isLoading?: boolean;
};

const StyledButtonContainer = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[3]};
  grid-auto-columns: minmax(${themeCssVariables.spacing[0]}, 1fr);
  grid-auto-flow: column;
  margin-top: ${themeCssVariables.spacing[8]};
  width: 100%;
`;

export const AuthorizeActionButtons = ({
  onAuthorize,
  authorizeLabel,
  onCancel,
  isLoading,
}: AuthorizeActionButtonsProps) => {
  const { t } = useLingui();

  return (
    <StyledButtonContainer>
      <MainButton
        elevated={false}
        onClick={onCancel}
        fullWidth
        disabled={isLoading}
        variant="outline"
      >
        {isDefined(onAuthorize) ? t`Cancel` : t`Close`}
      </MainButton>
      {isDefined(onAuthorize) && (
        <MainButton
          elevated={false}
          onClick={onAuthorize}
          disabled={isLoading}
          fullWidth
        >
          {authorizeLabel ?? (isLoading ? t`Authorizing...` : t`Authorize`)}
        </MainButton>
      )}
    </StyledButtonContainer>
  );
};
