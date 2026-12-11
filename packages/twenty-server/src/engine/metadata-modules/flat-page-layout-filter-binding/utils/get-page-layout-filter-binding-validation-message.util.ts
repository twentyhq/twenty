import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import {
  compositeTypeDefinitions,
  FieldMetadataType,
  WidgetType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';

const COMPATIBLE_FIELDS_BY_FILTER_TYPE: Record<
  PageLayoutFilterType,
  {
    fieldTypes: readonly FieldMetadataType[];
    incompatibleFieldMessage: MessageDescriptor;
  }
> = {
  DATE: {
    fieldTypes: [FieldMetadataType.DATE, FieldMetadataType.DATE_TIME],
    incompatibleFieldMessage: msg`Choose a date or date-time field.`,
  },
  SELECT: {
    fieldTypes: [FieldMetadataType.SELECT, FieldMetadataType.MULTI_SELECT],
    incompatibleFieldMessage: msg`Choose a select or multi-select field.`,
  },
};

export const getPageLayoutFilterBindingValidationMessage = ({
  filter,
  widget,
  tab,
  field,
  subFieldName,
  shouldIgnoreUnavailableTargets = false,
}: {
  filter: { pageLayoutId: string; type: PageLayoutFilterType };
  widget:
    | {
        type: WidgetType;
        objectMetadataId: string | null;
        isActive: boolean;
        deletedAt: string | null;
      }
    | undefined;
  tab:
    | { pageLayoutId: string; isActive: boolean; deletedAt: string | null }
    | undefined;
  field:
    | {
        objectMetadataId: string;
        type: FieldMetadataType;
        isActive: boolean;
      }
    | undefined;
  subFieldName?: string | null;
  shouldIgnoreUnavailableTargets?: boolean;
}): MessageDescriptor | undefined => {
  if (
    !isDefined(widget) ||
    !widget.isActive ||
    isDefined(widget.deletedAt) ||
    !isDefined(tab) ||
    !tab.isActive ||
    isDefined(tab.deletedAt)
  ) {
    return shouldIgnoreUnavailableTargets
      ? undefined
      : msg`Choose an active widget on this layout.`;
  }

  if (!isDefined(field) || !field.isActive) {
    return shouldIgnoreUnavailableTargets
      ? undefined
      : msg`Choose an active field from the widget's object.`;
  }

  if (tab.pageLayoutId !== filter.pageLayoutId) {
    return msg`Choose an active widget on this layout.`;
  }

  if (
    widget.type !== WidgetType.GRAPH &&
    widget.type !== WidgetType.RECORD_TABLE
  ) {
    return msg`Choose a chart or record table.`;
  }

  if (field.objectMetadataId !== widget.objectMetadataId) {
    return msg`Choose an active field from the widget's object.`;
  }

  const subField = isDefined(subFieldName)
    ? compositeTypeDefinitions
        .get(field.type)
        ?.properties.find((property) => property.name === subFieldName)
    : undefined;

  if (isDefined(subFieldName) && !isDefined(subField)) {
    return msg`Choose a valid part of the field.`;
  }

  const { fieldTypes, incompatibleFieldMessage } =
    COMPATIBLE_FIELDS_BY_FILTER_TYPE[filter.type];

  if (!fieldTypes.includes(subField?.type ?? field.type)) {
    return incompatibleFieldMessage;
  }

  return undefined;
};
