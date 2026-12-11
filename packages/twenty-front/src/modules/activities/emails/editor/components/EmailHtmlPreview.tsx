import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type SyntheticEvent, useMemo, useState } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CANVAS_THEME_DEFAULTS, isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { EMAIL_PREVIEW_MOBILE_WIDTH } from '@/activities/emails/editor/constants/EmailPreviewMobileWidth';
import { sanitizeEmailHtmlPreview } from '@/activities/emails/editor/utils/sanitizeEmailHtmlPreview';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';

const StyledPreviewFrame = styled.iframe<{ minHeight: number }>`
  border: none;
  display: block;
  // Fills a pane that has a height, like the editor beside it, so no app background shows below.
  min-height: max(${({ minHeight }) => minHeight}px, 100%);
  width: 100%;
`;

const StyledMobileStage = styled.div`
  background-color: ${themeCssVariables.background.secondary};
  box-sizing: border-box;
  min-height: 100%;
  padding: ${themeCssVariables.spacing[4]};
`;

const StyledMobileScreen = styled.div`
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  margin: 0 auto;
  max-width: ${EMAIL_PREVIEW_MOBILE_WIDTH}px;
  overflow: hidden;
`;

type EmailHtmlPreviewProps = {
  html: string;
  minHeight: number;
  device?: EmailPreviewDevice;
};

export const EmailHtmlPreview = ({
  html,
  minHeight,
  device = 'desktop',
}: EmailHtmlPreviewProps) => {
  const { t } = useLingui();
  const [contentHeight, setContentHeight] = useState<number>();
  const sanitizedHtml = useMemo(() => sanitizeEmailHtmlPreview(html), [html]);

  const handleLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
    const previewDocument = event.currentTarget.contentDocument;

    if (isDefined(previewDocument)) {
      setContentHeight(previewDocument.documentElement.scrollHeight);
    }
  };

  const previewFrame = (
    <StyledPreviewFrame
      // Remounts on a device change so the height is measured again at the new width.
      key={device}
      title={t`Email preview`}
      // No allow-scripts: same-origin only lets the app measure the content height.
      sandbox={doNotTranslate(
        'allow-same-origin allow-popups allow-popups-to-escape-sandbox',
      )}
      srcDoc={sanitizedHtml}
      minHeight={minHeight}
      // The email's own page color, as in the rich canvas, whatever the app theme.
      style={{
        backgroundColor: CANVAS_THEME_DEFAULTS.pageBackground,
        height: contentHeight,
      }}
      onLoad={handleLoad}
    />
  );

  if (device === 'mobile') {
    return (
      <StyledMobileStage>
        <StyledMobileScreen>{previewFrame}</StyledMobileScreen>
      </StyledMobileStage>
    );
  }

  return previewFrame;
};
