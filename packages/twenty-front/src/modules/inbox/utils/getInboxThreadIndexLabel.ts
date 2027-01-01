import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { INBOX_LABEL } from '@/inbox/constants/InboxLabel';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const getInboxThreadIndexLabel = ({
  objectMetadataItem: { nameSingular, labelPlural },
  isInboxEnabled,
  translate,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >;
  isInboxEnabled: boolean;
  translate: (message: MessageDescriptor) => string;
}) => {
  if (
    !isInboxEnabled ||
    nameSingular !== StandardObjectNameSingular.InboxThread
  ) {
    return labelPlural;
  }

  const defaultLabels = [
    doNotTranslate('Chats'),
    doNotTranslate('Inbox threads'),
    translate(msg({ message: 'Chats', context: 'objectMetadata.labelPlural' })),
    translate(
      msg({ message: 'Inbox threads', context: 'objectMetadata.labelPlural' }),
    ),
  ];

  return defaultLabels.includes(labelPlural)
    ? translate(INBOX_LABEL)
    : labelPlural;
};
