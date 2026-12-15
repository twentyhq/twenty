import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { PAGE_LAYOUT_FILTER_FIELD_TYPES } from 'twenty-shared/constants';
import {
  compositeTypeDefinitions,
  type FieldMetadataType,
  WidgetType,
  type PageLayoutFilterType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const INCOMPATIBLE_FIELD_MESSAGE_BY_FILTER_TYPE: Record<
  PageLayoutFilterType,
  MessageDescriptor
> = {
  DATE: msg`Choose a date or date-time field.`,
  SELECT: msg`Choose a select or multi-select field.`,
  RELATION: msg`Choose a many-to-one relation field.`,
  NUMBER: msg`Choose a number, currency or rating field.`,
  TEXT: msg`Choose a text, emails, phones, links or full name field.`,
};

export const getPageLayoutFilterBindingValidationMessage = ({
  filter,
  widget,
  tab,
  field,
  subFieldName,
  shouldIgnoreUnavailableTargets = false,
}: {
  filter: {
    pageLayoutId: string;
    type: PageLayoutFilterType;
    targetObjectMetadataId: string | null;
  };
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
        isManyToOneRelation: boolean;
        relationTargetObjectMetadataId: string | null;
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

  if (filter.type === 'TEXT' && isDefined(subFieldName)) {
    return msg`Choose the whole field, not one of its parts.`;
  }

  if (
    !PAGE_LAYOUT_FILTER_FIELD_TYPES[filter.type].includes(
      subField?.type ?? field.type,
    )
  ) {
    return INCOMPATIBLE_FIELD_MESSAGE_BY_FILTER_TYPE[filter.type];
  }

  if (filter.type !== 'RELATION') {
    return undefined;
  }

  if (!field.isManyToOneRelation) {
    return INCOMPATIBLE_FIELD_MESSAGE_BY_FILTER_TYPE.RELATION;
  }

  if (
    isDefined(filter.targetObjectMetadataId) &&
    field.relationTargetObjectMetadataId !== filter.targetObjectMetadataId
  ) {
    return msg`Choose a relation field pointing to the filter's object.`;
  }

  return undefined;
};
