import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useContext, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ChatBareAppLinkChip } from '@/ai-chat/message-content/components/ChatBareAppLinkChip';
import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { ChatSettingsLinkChip } from '@/ai-chat/message-content/components/ChatSettingsLinkChip';
import { ChatReferenceNavigationEnabledContext } from '@/ai-chat/message-content/contexts/ChatReferenceNavigationEnabledContext';
import { getBareUrlLabel } from '@/ai-chat/message-content/utils/getBareUrlLabel';
import { getChatReferenceIdentityFromAppPath } from '@/ai-chat/message-content/utils/getChatReferenceIdentityFromAppPath';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type InternalMarkdownLinkProps = {
  appPath: string;
  isBareUrl: boolean;
  title?: string;
  children?: ReactNode;
  renderText: (children: ReactNode) => ReactNode;
};

export const InternalMarkdownLink = ({
  appPath,
  isBareUrl,
  title,
  children,
  renderText,
}: InternalMarkdownLinkProps) => {
  const { t } = useLingui();
  const isNavigationEnabled = useContext(ChatReferenceNavigationEnabledContext);
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const referenceIdentity = getChatReferenceIdentityFromAppPath({
    appPath,
    objectMetadataItems,
  });

  if (isDefined(referenceIdentity) && isNonEmptyString(children)) {
    return isBareUrl ? (
      <ChatBareAppLinkChip
        reference={referenceIdentity}
        objectMetadataItems={objectMetadataItems}
        fallbackLabel={getBareUrlLabel(children)}
        linkPath={appPath}
      />
    ) : (
      <ChatReferenceChip
        reference={{
          ...referenceIdentity,
          displayName: children,
          linkPath: appPath,
        }}
      />
    );
  }

  if (
    appPath.startsWith(`/${AppPath.Settings}/`) &&
    isNonEmptyString(children)
  ) {
    return (
      <ChatSettingsLinkChip
        path={appPath}
        label={isBareUrl ? t`Settings` : children}
      />
    );
  }

  if (!isNavigationEnabled) {
    return <span>{renderText(children)}</span>;
  }

  return (
    <Link className="markdown-link" to={appPath} title={title}>
      {renderText(children)}
    </Link>
  );
};
