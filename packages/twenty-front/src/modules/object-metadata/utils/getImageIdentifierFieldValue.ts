import { isNonEmptyString } from '@sniptt/guards';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isFieldAvatarValue } from '@/object-record/record-field/ui/types/guards/isFieldAvatarValue';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { FieldMetadataType } from 'twenty-shared/types';
import { getLinkFaviconUrl, isDefined } from 'twenty-shared/utils';

export const getImageIdentifierFieldValue = (
  record: ObjectRecord,
  imageIdentifierFieldMetadataItem: FieldMetadataItem | undefined,
  allowRequestsToTwentyIcons?: boolean,
): string | null => {
  if (!isDefined(imageIdentifierFieldMetadataItem?.name)) {
    return null;
  }

  const fieldValue = record[imageIdentifierFieldMetadataItem.name];

  if (!isDefined(fieldValue)) {
    return null;
  }

  switch (imageIdentifierFieldMetadataItem.type) {
    case FieldMetadataType.FILES: {
      const url = Array.isArray(fieldValue) ? fieldValue[0]?.url : undefined;

      return isNonEmptyString(url) ? url : null;
    }
    case FieldMetadataType.AVATAR:
    case FieldMetadataType.ICON: {
      const url = isFieldAvatarValue(fieldValue)
        ? fieldValue.files?.[0]?.url
        : undefined;

      return isNonEmptyString(url) ? url : null;
    }
    case FieldMetadataType.LINKS: {
      if (allowRequestsToTwentyIcons !== true) {
        return null;
      }

      const primaryLinkUrl =
        typeof fieldValue === 'object' && 'primaryLinkUrl' in fieldValue
          ? fieldValue.primaryLinkUrl
          : undefined;

      return isNonEmptyString(primaryLinkUrl)
        ? (getLinkFaviconUrl(primaryLinkUrl) ?? null)
        : null;
    }
    default:
      return null;
  }
};
