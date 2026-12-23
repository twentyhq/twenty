import { gql } from '@apollo/client';

export const PAGE_LAYOUT_FILTER_FRAGMENT = gql`
  fragment PageLayoutFilterFragment on PageLayoutFilter {
    id
    type
    label
    icon
    position
    fieldMetadataId
    targetObjectMetadataId
    defaultValue {
      operand
      value
    }
    bindings {
      id
      pageLayoutWidgetId
      fieldMetadataId
      relationTargetFieldMetadataId
      subFieldName
    }
  }
`;
