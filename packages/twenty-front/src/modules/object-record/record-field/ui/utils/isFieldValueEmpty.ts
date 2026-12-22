import { isArray, isNonEmptyArray, isString } from '@sniptt/guards';

import { getFieldLinkDefinedLinks } from '@/object-record/record-field/ui/meta-types/input/utils/getFieldLinkDefinedLinks';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldActor } from '@/object-record/record-field/ui/types/guards/isFieldActor';
import { isFieldActorValue } from '@/object-record/record-field/ui/types/guards/isFieldActorValue';
import { isFieldAddress } from '@/object-record/record-field/ui/types/guards/isFieldAddress';
import { isFieldAddressValue } from '@/object-record/record-field/ui/types/guards/isFieldAddressValue';
import { isFieldArray } from '@/object-record/record-field/ui/types/guards/isFieldArray';
import { isFieldArrayValue } from '@/object-record/record-field/ui/types/guards/isFieldArrayValue';
import { isFieldAvatar } from '@/object-record/record-field/ui/types/guards/isFieldAvatar';
import { isFieldAvatarValue } from '@/object-record/record-field/ui/types/guards/isFieldAvatarValue';
import { isFieldBoolean } from '@/object-record/record-field/ui/types/guards/isFieldBoolean';
import { isFieldFiles } from '@/object-record/record-field/ui/types/guards/isFieldFiles';
import { isFieldFilesValue } from '@/object-record/record-field/ui/types/guards/isFieldFilesValue';
import { isFieldCurrency } from '@/object-record/record-field/ui/types/guards/isFieldCurrency';
import { isFieldCurrencyValue } from '@/object-record/record-field/ui/types/guards/isFieldCurrencyValue';
import { isFieldDate } from '@/object-record/record-field/ui/types/guards/isFieldDate';
import { isFieldDateTime } from '@/object-record/record-field/ui/types/guards/isFieldDateTime';
import { isFieldEmails } from '@/object-record/record-field/ui/types/guards/isFieldEmails';
import { isFieldEmailsValue } from '@/object-record/record-field/ui/types/guards/isFieldEmailsValue';
import { isFieldFullName } from '@/object-record/record-field/ui/types/guards/isFieldFullName';
import { isFieldFullNameValue } from '@/object-record/record-field/ui/types/guards/isFieldFullNameValue';
import { isFieldIcon } from '@/object-record/record-field/ui/types/guards/isFieldIcon';
import { isFieldIconValue } from '@/object-record/record-field/ui/types/guards/isFieldIconValue';
import { isFieldLinks } from '@/object-record/record-field/ui/types/guards/isFieldLinks';
import { isFieldLinksValue } from '@/object-record/record-field/ui/types/guards/isFieldLinksValue';
import { isFieldMorphRelation } from '@/object-record/record-field/ui/types/guards/isFieldMorphRelation';
import { isFieldMultiSelect } from '@/object-record/record-field/ui/types/guards/isFieldMultiSelect';
import { isFieldMultiSelectValue } from '@/object-record/record-field/ui/types/guards/isFieldMultiSelectValue';
import { isFieldNumber } from '@/object-record/record-field/ui/types/guards/isFieldNumber';
import { isFieldPhones } from '@/object-record/record-field/ui/types/guards/isFieldPhones';
import { isFieldPhonesValue } from '@/object-record/record-field/ui/types/guards/isFieldPhonesValue';
import { isFieldPosition } from '@/object-record/record-field/ui/types/guards/isFieldPosition';
import { isFieldRating } from '@/object-record/record-field/ui/types/guards/isFieldRating';
import { isFieldRawJson } from '@/object-record/record-field/ui/types/guards/isFieldRawJson';
import { isFieldRelation } from '@/object-record/record-field/ui/types/guards/isFieldRelation';
import { isFieldRichText } from '@/object-record/record-field/ui/types/guards/isFieldRichText';
import { isFieldRichTextValue } from '@/object-record/record-field/ui/types/guards/isFieldRichTextValue';
import { isFieldSelect } from '@/object-record/record-field/ui/types/guards/isFieldSelect';
import { isFieldSelectValue } from '@/object-record/record-field/ui/types/guards/isFieldSelectValue';
import { isFieldText } from '@/object-record/record-field/ui/types/guards/isFieldText';
import { isFieldTsVector } from '@/object-record/record-field/ui/types/guards/isFieldTsVectorValue';
import { isFieldUuid } from '@/object-record/record-field/ui/types/guards/isFieldUuid';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

const isValueEmpty = (value: unknown) =>
  !isDefined(value) || (isString(value) && value === '');

export const isFieldValueEmpty = ({
  fieldDefinition,
  fieldValue,
  selectOptionValues,
}: {
  fieldDefinition: Pick<FieldDefinition<FieldMetadata>, 'type'>;
  fieldValue: unknown;
  selectOptionValues?: string[];
}) => {
  if (
    isFieldUuid(fieldDefinition) ||
    isFieldText(fieldDefinition) ||
    isFieldDateTime(fieldDefinition) ||
    isFieldDate(fieldDefinition) ||
    isFieldNumber(fieldDefinition) ||
    isFieldRating(fieldDefinition) ||
    isFieldBoolean(fieldDefinition) ||
    isFieldRawJson(fieldDefinition) ||
    isFieldPosition(fieldDefinition)
  ) {
    return isValueEmpty(fieldValue);
  }

  if (isFieldSelect(fieldDefinition)) {
    return (
      !isFieldSelectValue(fieldValue, selectOptionValues) ||
      !isDefined(fieldValue)
    );
  }

  if (isFieldRelation(fieldDefinition)) {
    if (isArray(fieldValue)) {
      return !isNonEmptyArray(fieldValue);
    }
    return isValueEmpty(fieldValue);
  }

  if (isFieldMorphRelation(fieldDefinition)) {
    if (!isArray(fieldValue)) {
      return isValueEmpty(fieldValue);
    }

    const areValuesEmpty = fieldValue
      .filter(isDefined)
      .every((fieldValueWithObjectNameSingular) => {
        if ('value' in fieldValueWithObjectNameSingular) {
          const value = fieldValueWithObjectNameSingular?.value;
          if (!isArray(value)) {
            return isValueEmpty(value);
          }
          return !isNonEmptyArray(value);
        }
        return true;
      });
    return areValuesEmpty;
  }

  if (isFieldMultiSelect(fieldDefinition) || isFieldArray(fieldDefinition)) {
    return (
      !isFieldArrayValue(fieldValue) ||
      !isFieldMultiSelectValue(fieldValue, selectOptionValues) ||
      !isDefined(fieldValue) ||
      !isNonEmptyArray(fieldValue)
    );
  }

  if (isFieldFiles(fieldDefinition)) {
    return (
      !isFieldFilesValue(fieldValue) ||
      !isDefined(fieldValue) ||
      !isNonEmptyArray(fieldValue)
    );
  }

  if (isFieldCurrency(fieldDefinition)) {
    return (
      !isFieldCurrencyValue(fieldValue) ||
      isValueEmpty(fieldValue?.amountMicros)
    );
  }

  if (isFieldFullName(fieldDefinition)) {
    return (
      !isFieldFullNameValue(fieldValue) ||
      (isValueEmpty(fieldValue?.firstName) &&
        isValueEmpty(fieldValue?.lastName))
    );
  }

  if (isFieldIcon(fieldDefinition)) {
    return !isFieldIconValue(fieldValue) || isValueEmpty(fieldValue.name);
  }

  if (isFieldAvatar(fieldDefinition)) {
    return (
      !isFieldAvatarValue(fieldValue) ||
      (isValueEmpty(fieldValue.iconName) &&
        isValueEmpty(fieldValue.emoji) &&
        !isNonEmptyArray(fieldValue.files))
    );
  }

  if (isFieldAddress(fieldDefinition)) {
    return (
      !isFieldAddressValue(fieldValue) ||
      (isValueEmpty(fieldValue?.addressStreet1) &&
        isValueEmpty(fieldValue?.addressStreet2) &&
        isValueEmpty(fieldValue?.addressCity) &&
        isValueEmpty(fieldValue?.addressState) &&
        isValueEmpty(fieldValue?.addressPostcode) &&
        isValueEmpty(fieldValue?.addressCountry))
    );
  }

  if (isFieldLinks(fieldDefinition)) {
    if (!isFieldLinksValue(fieldValue)) {
      return true;
    }

    const definedLinks = getFieldLinkDefinedLinks(fieldValue);
    const isFieldLinksEmpty = definedLinks.length === 0;

    return isFieldLinksEmpty;
  }

  if (isFieldActor(fieldDefinition)) {
    return !isFieldActorValue(fieldValue) || isValueEmpty(fieldValue.name);
  }

  if (isFieldEmails(fieldDefinition)) {
    return (
      !isFieldEmailsValue(fieldValue) || isValueEmpty(fieldValue.primaryEmail)
    );
  }

  if (isFieldPhones(fieldDefinition)) {
    return (
      !isFieldPhonesValue(fieldValue) ||
      isValueEmpty(fieldValue.primaryPhoneNumber)
    );
  }

  if (isFieldTsVector(fieldDefinition)) {
    return false;
  }

  if (isFieldRichText(fieldDefinition)) {
    return (
      !isFieldRichTextValue(fieldValue) ||
      (isValueEmpty(fieldValue?.tiptap) &&
        isValueEmpty(fieldValue?.blocknote) &&
        isValueEmpty(fieldValue?.markdown))
    );
  }

  throw new Error(
    doNotTranslate(
      `Entity field type not supported in isFieldValueEmpty : ${fieldDefinition.type}}`,
    ),
  );
};
