import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import { t } from 'twenty-sdk/front-component';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';
import { getPublicAssetUrl } from 'twenty-sdk/utils';

import { WhatsappHistoryImportStatus } from 'src/front-components/components/WhatsappHistoryImportStatus';
import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';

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

const StyledLogo = styled.img`
  flex-shrink: 0;
  height: ${() => themeCssVariables.spacing[4]};
  width: ${() => themeCssVariables.spacing[4]};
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

type WhatsappAccountFieldProps = {
  connectionProviderLogoUrl: string | null;
  name: string;
  handle: string;
  historyImport: WhatsappHistoryImportState | null;
  importProgress: number | undefined;
};

export const WhatsappAccountField = ({
  connectionProviderLogoUrl,
  name,
  handle,
  historyImport,
  importProgress,
}: WhatsappAccountFieldProps) => {
  const labelId = useId();
  const hasDistinctName = isNonEmptyString(name) && name !== handle;

  return (
    <StyledContainer>
      <StyledLabel id={labelId}>{t('Account')}</StyledLabel>
      <StyledValue aria-labelledby={labelId}>
        <StyledLogo
          src={
            connectionProviderLogoUrl ??
            getPublicAssetUrl('whatsapp-logomark.svg')
          }
          alt=""
        />
        <StyledText>
          {hasDistinctName ? (
            <OverflowingTextWithTooltip
              text={
                <>
                  {name} <StyledHandle>{handle}</StyledHandle>
                </>
              }
              tooltipContent={`${name} ${handle}`}
            />
          ) : (
            <OverflowingTextWithTooltip text={handle} />
          )}
        </StyledText>
        <StyledStatus>
          <WhatsappHistoryImportStatus
            historyImport={historyImport}
            progress={importProgress}
          />
        </StyledStatus>
      </StyledValue>
    </StyledContainer>
  );
};
