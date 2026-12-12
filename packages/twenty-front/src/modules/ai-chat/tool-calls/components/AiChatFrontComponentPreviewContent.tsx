import { Button } from 'twenty-ui/primitives/input';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Suspense, useMemo, useState } from 'react';
import { PageLayoutType } from 'twenty-shared/types';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { Badge } from 'twenty-ui/primitives/data-display';
import { themeCssVariables, useThemeColorScheme } from 'twenty-ui/theme';

import { useAiChatPreviewMetadataPermission } from '@/ai-chat/tool-calls/hooks/useAiChatPreviewMetadataPermission';
import { useFrontComponentApplicationTokenPair } from '@/front-components/hooks/useFrontComponentApplicationTokenPair';
import { createQueryFrontComponentPreviewMetadata } from '@/ai-chat/tool-calls/utils/createQueryFrontComponentPreviewMetadata';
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

  &[data-unframed] {
    border: 0;
    border-radius: 0;
    margin: calc(-1 * ${themeCssVariables.spacing[2]});
    padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  }
`;

const StyledContent = styled.div`
  display: flex;
  flex-direction: column;
  max-height: calc(3 * ${themeCssVariables.spacing[30]});
  min-height: ${themeCssVariables.spacing[30]};
  overflow: auto;
  width: 100%;
`;

type AiChatFrontComponentPreviewContentProps = {
  draftId: string;
  isFramed?: boolean;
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
  isFramed = true,
  preview,
  error,
  isRendered,
  loadPreview,
  reportPreviewError,
  reportPreviewRendered,
}: AiChatFrontComponentPreviewContentProps) => {
  const { t } = useLingui();
  const colorScheme = useThemeColorScheme();
  const { loadFrontComponentApplicationTokenPair } =
    useFrontComponentApplicationTokenPair();
  const {
    previewRef,
    requestPermission,
    setPermission,
    isPermissionRequested,
  } = useAiChatPreviewMetadataPermission(draftId);
  const applicationId = preview?.applicationId;
  const queryMetadata = useMemo(
    () =>
      isDefined(applicationId)
        ? createQueryFrontComponentPreviewMetadata(async () => {
            if (!(await requestPermission())) {
              throw new CustomError(
                t`Live metadata access was not granted for this preview.`,
                'AI_FRONT_COMPONENT_PREVIEW_METADATA_ACCESS_DENIED',
              );
            }
            const { applicationAccessToken } =
              await loadFrontComponentApplicationTokenPair(applicationId);
            return applicationAccessToken.token;
          })
        : undefined,
    [
      applicationId,
      loadFrontComponentApplicationTokenPair,
      requestPermission,
      t,
    ],
  );
  const [retryCount, setRetryCount] = useState(0);

  LazyFrontComponentSourceRenderer.preload();

  return (
    <StyledPreview ref={previewRef} data-unframed={isFramed ? undefined : ''}>
      <AiChatFrontComponentPreviewEffect
        key={retryCount}
        loadPreview={loadPreview}
      />
      {isFramed && (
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
      )}
      {isDefined(preview) && (
        <>
          {!preview.isCurrent && (
            <span>{t`A newer revision exists. Open the latest preview to save.`}</span>
          )}
          {isDefined(preview.publishedComponentId) && (
            <span>{t`Saved to Workspace app`}</span>
          )}
          {isPermissionRequested && (
            <div>
              <p>{t`Allow this preview to read workspace metadata, such as field names and options? The component can send that data to external services.`}</p>
              <Button size="sm" onClick={() => setPermission('denied')}>
                {t`Deny access`}
              </Button>
              <Button size="sm" onClick={() => setPermission('allowed')}>
                {t`Allow metadata access`}
              </Button>
            </div>
          )}
          <StyledContent
            hidden={isPermissionRequested}
            role="region"
            aria-label={t`Component preview with sample data`}
          >
            <Suspense fallback={<FrontComponentSkeletonLoader />}>
              <LazyFrontComponentSourceRenderer
                componentId={draftId}
                componentSource={preview.componentSource}
                sharedDependenciesSource={preview.sharedDependenciesSource}
                mockQueryResult={preview.mockQueryResult}
                queryMetadata={queryMetadata}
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
      {isDefined(error) && !isDefined(preview) && (
        <Button size="sm" onClick={() => setRetryCount((count) => count + 1)}>
          {t`Retry`}
        </Button>
      )}
    </StyledPreview>
  );
};
