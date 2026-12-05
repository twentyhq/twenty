import 'twenty-ui/style.css';

import styled from '@emotion/styled';
import { isUndefined } from '@sniptt/guards';
import {
  useLocale,
  useToolCall,
  useTranslate,
} from 'twenty-sdk/front-component';
import { IconTable } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Skeleton } from 'twenty-ui/primitives/feedback';
import { THEME_COMMON, themeCssVariables } from 'twenty-ui/theme';

import { FrontComponentThemeProvider } from 'src/front-components/components/FrontComponentThemeProvider';
import { ViewCardTable } from 'src/front-components/components/ViewCardTable';
import { ViewCardTableSkeleton } from 'src/front-components/components/ViewCardTableSkeleton';
import { useViewCardData } from 'src/front-components/hooks/use-view-card-data';
import { formatViewSummary } from 'src/front-components/utils/format-view-summary.util';
import { getIntlLocale } from 'src/front-components/utils/get-intl-locale.util';
import { openView } from 'src/front-components/utils/open-view.util';
import { parseShowViewInput } from 'src/front-components/utils/parse-show-view-input.util';

const StyledViewCard = styled.div`
  box-sizing: border-box;
  color: ${() => themeCssVariables.font.color.primary};
  display: flex;
  flex-direction: column;
  font-family: ${() => themeCssVariables.font.family};
  font-size: ${() => themeCssVariables.font.size.md};
  width: 100%;
`;

const StyledViewHeader = styled.div`
  align-items: center;
  display: flex;
  gap: ${() => themeCssVariables.spacing[2]};
  min-width: 0;
  padding: ${() => themeCssVariables.spacing[3]};
`;

const StyledViewIcon = styled.span<{ $isMuted: boolean }>`
  align-items: center;
  background-color: ${() => themeCssVariables.background.tertiary};
  border-radius: ${() => themeCssVariables.border.radius.sm};
  color: ${({ $isMuted }) =>
    $isMuted
      ? themeCssVariables.font.color.tertiary
      : themeCssVariables.font.color.secondary};
  display: flex;
  flex-shrink: 0;
  height: ${() => themeCssVariables.spacing[8]};
  justify-content: center;
  width: ${() => themeCssVariables.spacing[8]};
`;

const StyledViewHeading = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing['0.5']};
  min-width: 0;
`;

const StyledViewName = styled.span<{ $isUnavailable: boolean }>`
  color: ${({ $isUnavailable }) =>
    $isUnavailable
      ? themeCssVariables.font.color.secondary
      : themeCssVariables.font.color.primary};
  font-weight: ${({ $isUnavailable }) =>
    $isUnavailable
      ? themeCssVariables.font.weight.medium
      : themeCssVariables.font.weight.semiBold};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledViewSummary = styled.span`
  color: ${() => themeCssVariables.font.color.tertiary};
  font-size: ${() => themeCssVariables.font.size.sm};
`;

const StyledViewRecords = styled.div`
  border-top: 1px solid ${() => themeCssVariables.border.color.light};
  padding: 0 ${() => themeCssVariables.spacing[1]};
`;

const StyledViewFooter = styled.div`
  border-top: 1px solid ${() => themeCssVariables.border.color.medium};
  display: flex;
  padding: ${() => themeCssVariables.spacing[2]}
    ${() => themeCssVariables.spacing[3]};
`;

export const ViewCard = () => {
  const { t } = useTranslate();
  const locale = getIntlLocale(useLocale());
  const toolCall = useToolCall();
  // A streamed viewId can be cut short, so the view loads once the input is complete
  const showViewInput =
    toolCall?.status === 'input-streaming'
      ? undefined
      : parseShowViewInput(toolCall?.input);
  const viewCardDataState = useViewCardData(showViewInput?.viewId);

  if (isUndefined(showViewInput)) {
    return null;
  }

  const isUnavailable = viewCardDataState.status === 'unavailable';

  return (
    <FrontComponentThemeProvider>
      <StyledViewCard>
        <StyledViewHeader>
          <StyledViewIcon $isMuted={isUnavailable}>
            <IconTable size={THEME_COMMON.icon.size.md} />
          </StyledViewIcon>
          <StyledViewHeading>
            {viewCardDataState.status === 'loading' && (
              <Skeleton
                aria-label={t('Loading view')}
                width={themeCssVariables.spacing[32]}
                height={themeCssVariables.spacing[4]}
              />
            )}
            {viewCardDataState.status === 'unavailable' && (
              <StyledViewName $isUnavailable>
                {t('View not available')}
              </StyledViewName>
            )}
            {viewCardDataState.status === 'loaded' && (
              <>
                <StyledViewName $isUnavailable={false}>
                  {viewCardDataState.data.viewName}
                </StyledViewName>
                <StyledViewSummary>
                  {formatViewSummary({
                    objectLabelPlural: viewCardDataState.data.objectLabelPlural,
                    totalCount: viewCardDataState.data.totalCount,
                    locale,
                  })}
                </StyledViewSummary>
              </>
            )}
          </StyledViewHeading>
        </StyledViewHeader>
        {!isUnavailable && (
          <StyledViewRecords>
            {viewCardDataState.status === 'loaded' ? (
              <ViewCardTable data={viewCardDataState.data} />
            ) : (
              <ViewCardTableSkeleton />
            )}
          </StyledViewRecords>
        )}
        {viewCardDataState.status === 'loaded' && (
          <StyledViewFooter>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void openView({
                  objectNamePlural: viewCardDataState.data.objectNamePlural,
                  viewId: viewCardDataState.data.viewId,
                })
              }
            >
              {t('Open view')}
            </Button>
          </StyledViewFooter>
        )}
      </StyledViewCard>
    </FrontComponentThemeProvider>
  );
};
