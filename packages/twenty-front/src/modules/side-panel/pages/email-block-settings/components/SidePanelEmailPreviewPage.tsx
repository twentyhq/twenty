import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconDeviceDesktop, IconDeviceMobile } from 'twenty-ui/icon';
import { useDebounce } from 'use-debounce';

import { EmailHtmlPreview } from '@/activities/emails/editor/components/EmailHtmlPreview';
import { EMAIL_PREVIEW_DESKTOP_WIDTH } from '@/activities/emails/editor/constants/EmailPreviewDesktopWidth';
import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
import { EmailRichEditorLivePreview } from '@/side-panel/pages/email-block-settings/components/EmailRichEditorLivePreview';
import { StyledEmailSidePanelHint } from '@/side-panel/pages/email-block-settings/components/StyledEmailSidePanelHint';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { TabList } from '@/ui/layout/tab-list/components/TabList';
import { TabListRoot } from '@/ui/layout/tab-list/components/TabListRoot';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { type SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';
import { NodeDimension } from '@/ui/utilities/dimensions/components/NodeDimension';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledViewport = styled(NodeDimension)`
  flex-grow: 1;
  min-height: 0;
  overflow: auto;
`;

const StyledDesktopFrame = styled.div`
  width: ${EMAIL_PREVIEW_DESKTOP_WIDTH}px;
`;

export const SidePanelEmailPreviewPage = () => {
  const { t } = useLingui();
  const activeEmailEditor = useAtomStateValue(activeEmailEditorState);
  const instanceId = useAvailableComponentInstanceIdOrThrow(
    SidePanelPageComponentInstanceContext,
  );
  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    instanceId,
  );
  const [viewportWidth, setViewportWidth] = useState(0);
  const [debouncedHtml] = useDebounce(
    activeEmailEditor?.mode === 'html' ? activeEmailEditor.html : '',
    300,
  );

  if (
    !isDefined(activeEmailEditor) ||
    (activeEmailEditor.mode === 'rich' && activeEmailEditor.editor.isDestroyed)
  ) {
    return (
      <StyledEmailSidePanelHint>{t`Open an email editor to preview it.`}</StyledEmailSidePanelHint>
    );
  }

  const device: EmailPreviewDevice =
    activeTabId === 'mobile' ? 'mobile' : 'desktop';

  const tabs: SingleTabProps<EmailPreviewDevice>[] = [
    { id: 'desktop', title: t`Desktop`, Icon: IconDeviceDesktop },
    { id: 'mobile', title: t`Mobile`, Icon: IconDeviceMobile },
  ];

  const preview =
    activeEmailEditor.mode === 'html' ? (
      <EmailHtmlPreview html={debouncedHtml} minHeight={0} device={device} />
    ) : (
      <EmailRichEditorLivePreview
        editor={activeEmailEditor.editor}
        device={device}
      />
    );

  // A narrow panel shows the desktop layout scaled down, not the email's narrow-screen layout.
  const desktopZoom =
    viewportWidth > 0
      ? Math.min(1, viewportWidth / EMAIL_PREVIEW_DESKTOP_WIDTH)
      : 1;

  return (
    <TabListRoot componentInstanceId={instanceId}>
      <StyledContainer>
        <TabList
          aria-label={t`Preview device`}
          tabs={tabs}
          behaveAsLinks={false}
          defaultActiveTabId="desktop"
          componentInstanceId={instanceId}
        />
        <StyledViewport
          onDimensionChange={({ width }) => setViewportWidth(width)}
        >
          {device === 'desktop' ? (
            <StyledDesktopFrame style={{ zoom: desktopZoom }}>
              {preview}
            </StyledDesktopFrame>
          ) : (
            preview
          )}
        </StyledViewport>
      </StyledContainer>
    </TabListRoot>
  );
};
