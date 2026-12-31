import { type AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { type ViewField } from '@/views/types/ViewField';
import { type ViewFieldGroup } from '@/views/types/ViewFieldGroup';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { type ViewFilterGroup } from '@/views/types/ViewFilterGroup';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { type ViewKey } from '@/views/types/ViewKey';
import { type ViewType } from '@/views/types/ViewType';
import {
  type ViewCalendarLayout,
  type ViewCallerPermissions,
  type ViewPresetFilter,
} from '~/generated-metadata/graphql';
import { type ViewSort } from '@/views/types/ViewSort';

export type View = {
  id: string;
  name: string;
  type: ViewType;
  key?: ViewKey | null;
  objectMetadataId: string;
  isCompact: boolean;
  viewFields: ViewField[];
  viewFieldGroups?: ViewFieldGroup[];
  viewGroups: ViewGroup[];
  viewFilters: ViewFilter[];
  viewFilterGroups?: ViewFilterGroup[];
  viewSorts: ViewSort[];
  kanbanAggregateOperation?: AggregateOperations | null;
  kanbanAggregateOperationFieldMetadataId?: string | null;
  mainGroupByFieldMetadataId?: string | null;
  shouldHideEmptyGroups: boolean;
  shouldDisplayGroupsAsTabs?: boolean | null;
  kanbanColumnWidth?: number | null;
  groupLoadLimit?: number | null;
  calendarFieldMetadataId?: string | null;
  calendarEndFieldMetadataId?: string | null;
  listPinnedFieldMetadataId?: string | null;
  calendarLayout?: ViewCalendarLayout | null;
  position: number;
  icon: string;
  anyFieldFilterValue?: string | null;
  presetFilter?: ViewPresetFilter | null;
  isPrivate: boolean;
  createdByUserWorkspaceId?: string | null;
  callerPermissions?: Pick<
    ViewCallerPermissions,
    'canUpdate' | 'canDelete' | 'canShare'
  >;
  applicationId?: string;
  universalIdentifier?: string;
  isActive: boolean;
};
