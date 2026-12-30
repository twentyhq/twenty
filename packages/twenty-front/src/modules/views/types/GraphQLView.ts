import { type View } from '@/views/types/View';
import { type AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { type ViewField } from '@/views/types/ViewField';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { type ViewFilterGroup } from '@/views/types/ViewFilterGroup';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { type ViewKey } from '@/views/types/ViewKey';
import { type ViewType } from '@/views/types/ViewType';
import {
  type ViewCalendarLayout,
  type ViewPresetFilter,
} from '~/generated-metadata/graphql';
import { type ViewSort } from '@/views/types/ViewSort';

export type GraphQLView = {
  id: string;
  name: string;
  type: ViewType;
  key?: ViewKey | null;
  mainGroupByFieldMetadataId?: string | null;
  shouldHideEmptyGroups: boolean;
  shouldDisplayGroupsAsTabs?: boolean | null;
  kanbanColumnWidth?: number | null;
  groupLoadLimit?: number | null;
  kanbanAggregateOperation?: AggregateOperations | null;
  kanbanAggregateOperationFieldMetadataId?: string | null;
  objectMetadataId: string;
  isCompact: boolean;
  viewFields: ViewField[];
  viewFilters: ViewFilter[];
  viewFilterGroups?: ViewFilterGroup[];
  viewSorts: ViewSort[];
  viewGroups: ViewGroup[];
  position: number;
  icon: string;
  anyFieldFilterValue?: string | null;
  presetFilter?: ViewPresetFilter | null;
  calendarLayout?: ViewCalendarLayout | null;
  calendarFieldMetadataId?: string | null;
  calendarEndFieldMetadataId?: string | null;
  listPinnedFieldMetadataId?: string | null;
  isPrivate: boolean;
  createdByUserWorkspaceId?: string | null;
  callerPermissions?: View['callerPermissions'];
  applicationId?: string;
};
