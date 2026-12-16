import { type ReactNode, useContext, useState } from 'react';
import {
  getIframeMediaAllow,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { FRONT_COMPONENT_HOST_UI_CLASS_NAME } from '@/constants/FrontComponentHostUiClassName';
import { IFRAME_MESSAGING_BRIDGE_PROPERTIES } from '@/constants/IframeMessagingBridgeProperties';
import { useHostIframeMessaging } from '@/host/iframe/hooks/useHostIframeMessaging';
import { FrontComponentIframeHostContext } from '@/host/elements/contexts/FrontComponentIframeHostContext';
import { useComposedElementRef } from '@/host/elements/hooks/useComposedElementRef';
import { useHtmlHostElementProps } from '@/host/elements/hooks/useHtmlHostElementProps';
import { createPlainHostElement } from '@/host/elements/utils/createPlainHostElement';
import { getIframeHostReactProps } from '@/host/elements/utils/getIframeHostReactProps';
import { getRequestedIframeMediaCapabilities } from '@/host/elements/utils/getRequestedIframeMediaCapabilities';

type HostIframeElementProps = {
  children?: ReactNode;
} & Record<string, unknown>;

export const HostIframeElement = ({
  children,
  ...propsWithBridge
}: HostIframeElementProps) => {
  const {
    [IFRAME_MESSAGING_BRIDGE_PROPERTIES.request]: messageCommands,
    [IFRAME_MESSAGING_BRIDGE_PROPERTIES.update]: onMessageUpdate,
    ...props
  } = propsWithBridge;
  const IframeHost = useContext(FrontComponentIframeHostContext);
  const { reactBindableProps, hostEnforcedProps, composedElementRef } =
    useHtmlHostElementProps({ props, htmlTag: 'iframe' });
  const [iframeElement, setIframeElement] = useState<Element | null>(null);
  const managedIframeElementRef = useComposedElementRef([
    composedElementRef,
    setIframeElement,
  ]);
  const iframeProps = getIframeHostReactProps({
    ...reactBindableProps,
    ...hostEnforcedProps,
  });

  // Only a granted iframe gets allow-same-origin, so messaging stays limited
  // to origins an admin approved for this app.
  useHostIframeMessaging({
    iframeElement,
    src: iframeProps.src,
    isEnabled:
      iframeElement instanceof HTMLIFrameElement &&
      iframeElement.sandbox.contains('allow-same-origin'),
    messageCommands,
    onMessageUpdate,
  });

  if (
    isDefined(IframeHost) &&
    isNonEmptyArray(getRequestedIframeMediaCapabilities(iframeProps.allow))
  ) {
    return (
      <IframeHost
        iframeProps={iframeProps}
        iframeElement={iframeElement}
        hostUiClassName={FRONT_COMPONENT_HOST_UI_CLASS_NAME}
        renderIframe={({ allow, sandbox }) =>
          createPlainHostElement({
            htmlTag: 'iframe',
            isVoid: false,
            reactBindableProps,
            hostEnforcedProps: {
              ...hostEnforcedProps,
              src: iframeProps.src,
              srcDoc: iframeProps.srcDoc,
              allow,
              sandbox,
            },
            composedElementRef: managedIframeElementRef,
            children,
          })
        }
      />
    );
  }

  return createPlainHostElement({
    htmlTag: 'iframe',
    isVoid: false,
    reactBindableProps,
    hostEnforcedProps: {
      ...hostEnforcedProps,
      allow: getIframeMediaAllow({ allow: iframeProps.allow }),
    },
    composedElementRef,
    children,
  });
};
