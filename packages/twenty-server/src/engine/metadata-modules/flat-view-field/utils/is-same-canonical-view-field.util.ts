type ViewFieldKey = {
  viewUniversalIdentifier: string;
  fieldMetadataUniversalIdentifier: string;
  isCanonical: boolean;
};

export const isSameCanonicalViewField = (
  viewField: ViewFieldKey,
  otherViewField: ViewFieldKey,
): boolean =>
  viewField.isCanonical &&
  otherViewField.isCanonical &&
  viewField.viewUniversalIdentifier ===
    otherViewField.viewUniversalIdentifier &&
  viewField.fieldMetadataUniversalIdentifier ===
    otherViewField.fieldMetadataUniversalIdentifier;
