import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type WebhookFormValues } from '@/settings/developers/validation-schemas/webhookFormSchema';
import { type Role } from '~/generated-metadata/graphql';

export type WebhookForm = {
  values: WebhookFormValues;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >[];
  roles: Pick<Role, 'id' | 'label' | 'canBeAssignedToApiKeys'>[];
};
