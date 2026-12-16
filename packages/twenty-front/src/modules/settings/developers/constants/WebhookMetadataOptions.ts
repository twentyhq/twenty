import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import {
  type IconComponent,
  IconBox,
  IconDatabase,
  IconFileInfo,
  IconListDetails,
  IconTable,
  IconWebhook,
} from 'twenty-ui/icon';

export const WEBHOOK_METADATA_OPTIONS: {
  label: MessageDescriptor;
  value: string;
  Icon: IconComponent;
}[] = [
  { label: msg`All Metadata`, value: 'metadata.*', Icon: IconFileInfo },
  { label: msg`Object`, value: 'metadata.objectMetadata', Icon: IconBox },
  {
    label: msg`Field`,
    value: 'metadata.fieldMetadata',
    Icon: IconListDetails,
  },
  { label: msg`View`, value: 'metadata.view', Icon: IconTable },
  {
    label: msg`View Field`,
    value: 'metadata.viewField',
    Icon: IconListDetails,
  },
  { label: msg`Index`, value: 'metadata.index', Icon: IconDatabase },
  { label: msg`Webhook`, value: 'metadata.webhook', Icon: IconWebhook },
];
