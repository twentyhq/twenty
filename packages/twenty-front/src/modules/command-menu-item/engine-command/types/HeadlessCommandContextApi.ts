import { type ContextStoreTargetedRecordsRule } from '@/context-store/types/ContextStoreTargetedRecordsRule';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type PanePagePlacement } from '@/pane-page/types/PanePagePlacement';
import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import {
  type NativePageKey,
  type Nullable,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import {
  type CommandMenuItemAvailabilityType,
  type EngineComponentKey,
  type CommandMenuItemPayload,
} from '~/generated-metadata/graphql';

export type HeadlessEngineCommandContextApi = {
  engineComponentKey: EngineComponentKey;
  contextStoreInstanceId: string;
  sourcePanePage?: PanePagePlacement | null;
  objectMetadataItem: Nullable<EnrichedObjectMetadataItem>;
  nativePageKey: NativePageKey | null;
  currentViewId: Nullable<string>;
  recordIndexId: Nullable<string>;
  hasAnySoftDeleteFilterOnView?: boolean;
  targetedRecordsRule: ContextStoreTargetedRecordsRule;
  selectedRecords: ObjectRecord[];
  graphqlFilter: Nullable<RecordGqlOperationFilter>;
  payload: Nullable<CommandMenuItemPayload>;
  navigationTargetObjectMetadataId: Nullable<string>;
  creationTargetObjectMetadataId?: string;
  isInSidePanel?: boolean;
};

export type HeadlessFrontComponentCommandContextApi =
  HeadlessEngineCommandContextApi & {
    frontComponentId: string;
  };

export type HeadlessTriggerWorkflowVersionCommandContextApi =
  HeadlessEngineCommandContextApi & {
    workflowId: string;
    workflowVersionId: string;
    coreWorkflowId?: string;
    coreWorkflowVersionId?: string;
    trigger: WorkflowTrigger | null;
    availabilityType: CommandMenuItemAvailabilityType;
    availabilityObjectMetadataId?: string | null;
  };

export type HeadlessCommandContextApi =
  | HeadlessEngineCommandContextApi
  | HeadlessFrontComponentCommandContextApi
  | HeadlessTriggerWorkflowVersionCommandContextApi;
