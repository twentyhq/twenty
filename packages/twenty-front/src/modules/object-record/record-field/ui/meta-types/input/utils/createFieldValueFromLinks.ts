import { type LinkRecord } from '@/object-record/record-field/ui/meta-types/input/types/LinkRecord';
import { type FieldLinksValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const createFieldValueFromLinks = (
  links: LinkRecord[],
): FieldLinksValue => {
  const [primaryLink, ...secondaryLinks] = links;

  return {
    primaryLinkUrl: primaryLink?.url ?? null,
    primaryLinkLabel: primaryLink?.label ?? null,
    secondaryLinks,
  };
};
