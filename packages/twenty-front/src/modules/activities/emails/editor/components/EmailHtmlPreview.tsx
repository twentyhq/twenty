import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type SyntheticEvent, useMemo, useState } from 'react';
import { CANVAS_THEME_DEFAULTS, isDefined } from 'twenty-shared/utils';

import { sanitizeEmailHtmlPreview } from '@/activities/emails/editor/utils/sanitizeEmailHtmlPreview';

const StyledPreviewFrame = styled.iframe<{ minHeight: number }>`
  border: none;
  display: block;
  min-height: ${({ minHeight }) => minHeight}px;
  width: 100%;
`;

type EmailHtmlPreviewProps = {
  html: string;
  minHeight: number;
};

export const EmailHtmlPreview = ({
  html,
  minHeight,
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

  return (
    <StyledPreviewFrame
      title={t`Email preview`}
      // No allow-scripts: same-origin only lets the app measure the content height.
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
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
};
