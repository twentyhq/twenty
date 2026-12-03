import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import { t } from 'twenty-sdk/front-component';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { LinkedinHistoryImportStatus } from 'src/front-components/components/LinkedinHistoryImportStatus';
import { type LinkedinHistoryImportState } from 'src/types/linkedin-history-import-state.type';

const StyledContainer = styled.div`
  border-bottom: 1px solid ${() => themeCssVariables.border.color.light};
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[1]};
  padding-bottom: ${() => themeCssVariables.spacing[6]};
`;

const StyledLabel = styled.span`
  color: ${() => themeCssVariables.font.color.tertiary};
  font-size: ${() => themeCssVariables.font.size.xs};
  font-weight: ${() => themeCssVariables.font.weight.semiBold};
`;

const StyledValue = styled.div`
  align-items: center;
  background-color: ${() => themeCssVariables.background.transparent.lighter};
  border: 1px solid ${() => themeCssVariables.border.color.medium};
  border-radius: ${() => themeCssVariables.border.radius.sm};
  color: ${() => themeCssVariables.font.color.primary};
  display: flex;
  gap: ${() => themeCssVariables.spacing[2]};
  height: ${() => themeCssVariables.spacing[8]};
  min-width: 0;
  padding: 0 ${() => themeCssVariables.spacing[2]};
`;

const StyledText = styled.div`
  flex: 1;
  min-width: 0;
`;

const StyledHandle = styled.span`
  color: ${() => themeCssVariables.font.color.tertiary};
`;

const StyledStatus = styled.span`
  display: flex;
  flex-shrink: 0;
`;

type LinkedinAccountFieldProps = {
  connectionProviderLogoUrl: string | null;
  name: string;
  handle: string;
  historyImport: LinkedinHistoryImportState | null;
  importProgress: number | undefined;
};

export const LinkedinAccountField = ({
  connectionProviderLogoUrl,
  name,
  handle,
  historyImport,
  importProgress,
}: LinkedinAccountFieldProps) => {
  const labelId = useId();
  const hasDistinctName = isNonEmptyString(name) && name !== handle;

  return (
    <StyledContainer>
      <StyledLabel id={labelId}>{t('Account')}</StyledLabel>
      <StyledValue role="group" aria-labelledby={labelId}>
        <Avatar
          src={connectionProviderLogoUrl}
          name="LinkedIn"
          size="md"
          shape="square"
          variant="outline"
        />
        <StyledText>
          <OverflowingTextWithTooltip
            text={
              <>
                {hasDistinctName ? name : handle}
                {hasDistinctName && <StyledHandle> {handle}</StyledHandle>}
              </>
            }
            tooltipContent={hasDistinctName ? `${name} ${handle}` : handle}
          />
        </StyledText>
        <StyledStatus>
          <LinkedinHistoryImportStatus
            historyImport={historyImport}
            progress={importProgress}
          />
        </StyledStatus>
      </StyledValue>
    </StyledContainer>
  );
};
