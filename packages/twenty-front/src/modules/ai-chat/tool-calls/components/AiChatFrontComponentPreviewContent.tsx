import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Suspense } from 'react';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Badge } from 'twenty-ui/primitives/data-display';
import { themeCssVariables, useThemeColorScheme } from 'twenty-ui/theme';

import { AiChatFrontComponentPreviewEffect } from '@/ai-chat/tool-calls/components/AiChatFrontComponentPreviewEffect';
import { type useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';
import { FrontComponentSkeletonLoader } from '@/front-components/components/FrontComponentSkeletonLoader';
import { LazyFrontComponentSourceRenderer } from '@/front-components/components/LazyFrontComponentSourceRenderer';

const StyledPreview = styled.div`
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  overflow: hidden;
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledContent = styled.div`
  height: calc(3 * ${themeCssVariables.spacing[30]});
  width: 100%;
`;

type AiChatFrontComponentPreviewContentProps = {
  draftId: string;
} & Pick<
  ReturnType<typeof useAiChatFrontComponentPreview>,
  | 'preview'
  | 'error'
  | 'isRendered'
  | 'loadPreview'
  | 'reportPreviewError'
  | 'reportPreviewRendered'
>;

export const AiChatFrontComponentPreviewContent = ({
  draftId,
  preview,
  error,
  isRendered,
  loadPreview,
  reportPreviewError,
  reportPreviewRendered,
}: AiChatFrontComponentPreviewContentProps) => {
  const { t } = useLingui();
  const colorScheme = useThemeColorScheme();

  LazyFrontComponentSourceRenderer.preload();

  return (
    <StyledPreview>
      <AiChatFrontComponentPreviewEffect loadPreview={loadPreview} />
      <div>
        <Badge>{t`Sample data`}</Badge>
        {isDefined(preview) && (
          <Badge>
            {preview.pageLayoutType === PageLayoutType.DASHBOARD
              ? t`Dashboard widget`
              : t`Record page widget`}
          </Badge>
        )}
      </div>
      {isDefined(preview) && (
        <>
          {!preview.isCurrent && (
            <span>{t`A newer revision exists. Open the latest preview to save.`}</span>
          )}
          {isDefined(preview.publishedComponentId) && (
            <span>{t`Saved to Workspace app`}</span>
          )}
          <StyledContent
            role="region"
            aria-label={t`Component preview with sample data`}
          >
            <Suspense fallback={<FrontComponentSkeletonLoader />}>
              <LazyFrontComponentSourceRenderer
                componentId={draftId}
                componentSource={preview.componentSource}
                sharedDependenciesSource={preview.sharedDependenciesSource}
                mockQueryResult={preview.mockQueryResult}
                selectedRecordIds={preview.selectedRecordIds}
                selectedObjectMetadata={preview.selectedObjectMetadata}
                colorScheme={colorScheme}
                onReady={reportPreviewRendered}
                onError={reportPreviewError}
              />
            </Suspense>
          </StyledContent>
        </>
      )}
      {!isRendered && !isDefined(error) && (
        <span role="status">
          {isDefined(preview) ? t`Rendering preview…` : t`Loading preview…`}
        </span>
      )}
      {isDefined(error) && <span role="alert">{error}</span>}
    </StyledPreview>
  );
};
