import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { WIDGET_TYPES_REQUIRING_RELATION_FIELD } from '@/page-layout/constants/WidgetTypesRequiringRelationField';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { WIDGET_TYPE_TO_RELATION_FIELD_NAME } from 'twenty-shared/constants';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type WidgetType } from '~/generated-metadata/graphql';

type GetTabsRenderableForTargetObjectParams = {
  tabs: PageLayoutTab[];
  targetObjectFields:
    | Pick<FieldMetadataItem, 'name' | 'isActive' | 'type'>[]
    | undefined;
  relationFieldNameByWidgetType?: Partial<Record<WidgetType, string>>;
};

export const getTabsRenderableForTargetObject = ({
  tabs,
  targetObjectFields,
  relationFieldNameByWidgetType = WIDGET_TYPE_TO_RELATION_FIELD_NAME,
}: GetTabsRenderableForTargetObjectParams): PageLayoutTab[] => {
  if (!isDefined(targetObjectFields)) {
    return tabs;
  }

  const relationFieldsByName = new Map(
    targetObjectFields
      .filter(
        (field) =>
          field.type === FieldMetadataType.RELATION ||
          field.type === FieldMetadataType.MORPH_RELATION,
      )
      .map((field) => [field.name, field]),
  );

  return tabs.filter((tab) =>
    tab.widgets.every((widget) => {
      const relationFieldName = relationFieldNameByWidgetType[widget.type];

      if (!isDefined(relationFieldName)) {
        return true;
      }

      const relationField = relationFieldsByName.get(relationFieldName);

      if (isDefined(relationField)) {
        return relationField.isActive === true;
      }

      return !WIDGET_TYPES_REQUIRING_RELATION_FIELD.includes(widget.type);
    }),
  );
};
