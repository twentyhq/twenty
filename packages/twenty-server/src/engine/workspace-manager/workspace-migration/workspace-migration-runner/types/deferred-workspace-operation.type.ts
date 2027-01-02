import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

type RecordAccessGroupPlanObjectStep = {
  type: 'object';
  objectMetadataId: string;
  accessGroupIdChanges?: {
    addedGroupHashes: string[];
    removedCompactIds: number[];
  };
  plannedRecordCount: number;
  computedRecordCount: number;
  afterRecordId?: string;
  isComputed: boolean;
};

type RecordAccessGroupPlanRecordStep = {
  type: 'record';
  objectMetadataId: string;
  recordIds: string[];
  fromRelatedObjectMetadataIds: string[];
  lockedRetry?: { attemptCount: number; retryAt: number; isExhausted: boolean };
  isComputed: boolean;
};

type DeferredWorkspaceOperationPayloadByName = {
  build_index: { indexMetadataId: string };
  build_recordPermissionIndexes: { objectMetadataId: string };
  validate_foreignKey: { fieldMetadataId: string };
  rebuild_object: { objectMetadataId: string };
  delete_logicFunctionResources: { flatLogicFunction: FlatLogicFunction };
  delete_workflowRuns: {
    coreWorkflowId: string;
    coreWorkflowVersionId?: string;
  };
  compute_recordAccessGroupIds: {
    steps: (
      | RecordAccessGroupPlanObjectStep
      | RecordAccessGroupPlanRecordStep
    )[];
  };
  sync_accessGroups: { isRelatedRecordPathChanged: boolean };
  compute_storedFormulaFields: {
    objectMetadataId: string;
    formulaFieldMetadataIds: string[];
    afterRecordId?: string | null;
  };
};

export type DeferredWorkspaceOperationName =
  keyof DeferredWorkspaceOperationPayloadByName;

export type DeferredWorkspaceOperationPayload<
  TName extends DeferredWorkspaceOperationName,
> = DeferredWorkspaceOperationPayloadByName[TName];

export type PersistedDeferredWorkspaceOperation = {
  name: DeferredWorkspaceOperationName;
  payload: DeferredWorkspaceOperationPayloadByName[DeferredWorkspaceOperationName];
};

export type DeferredWorkspaceOperation = {
  [TName in DeferredWorkspaceOperationName]: {
    name: TName;
    payload: DeferredWorkspaceOperationPayloadByName[TName];
  };
}[DeferredWorkspaceOperationName];
