import { VIEW_FIELD_FRAGMENT } from '@/views/graphql/fragments/viewFieldFragment';
import { VIEW_FIELD_GROUP_FRAGMENT } from '@/views/graphql/fragments/viewFieldGroupFragment';
import { VIEW_FILTER_FRAGMENT } from '@/views/graphql/fragments/viewFilterFragment';
import { VIEW_FILTER_GROUP_FRAGMENT } from '@/views/graphql/fragments/viewFilterGroupFragment';
import { VIEW_GROUP_FRAGMENT } from '@/views/graphql/fragments/viewGroupFragment';
import { VIEW_SORT_FRAGMENT } from '@/views/graphql/fragments/viewSortFragment';
import { gql } from '@apollo/client';

export const VIEW_FRAGMENT = gql`
  ${VIEW_FIELD_GROUP_FRAGMENT}
  ${VIEW_FIELD_FRAGMENT}
  ${VIEW_FILTER_FRAGMENT}
  ${VIEW_FILTER_GROUP_FRAGMENT}
  ${VIEW_SORT_FRAGMENT}
  ${VIEW_GROUP_FRAGMENT}

  fragment ViewFragment on View {
    id
    name
    objectMetadataId
    type
    key
    icon
    position
    isCompact
    kanbanAggregateOperation
    kanbanAggregateOperationFieldMetadataId
    mainGroupByFieldMetadataId
    shouldHideEmptyGroups
    shouldDisplayGroupsAsTabs
    kanbanColumnWidth
    groupLoadLimit
    anyFieldFilterValue
    presetFilter
    calendarFieldMetadataId
    calendarEndFieldMetadataId
    listPinnedFieldMetadataId
    calendarLayout
    isPrivate
    createdByUserWorkspaceId
    applicationId
    universalIdentifier
    isActive
    viewFieldIds
    viewFilterIds
    viewFilterGroupIds
    viewSortIds
    viewGroupIds
    viewFieldGroupIds
    viewFields {
      ...ViewFieldFragment
    }
    viewFieldGroups {
      ...ViewFieldGroupFragment
    }
    viewFilters {
      ...ViewFilterFragment
    }
    viewFilterGroups {
      ...ViewFilterGroupFragment
    }
    viewSorts {
      ...ViewSortFragment
    }
    viewGroups {
      ...ViewGroupFragment
    }
  }
`;
