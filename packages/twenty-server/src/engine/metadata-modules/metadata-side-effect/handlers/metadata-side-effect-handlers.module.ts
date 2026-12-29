import { FieldMetadataOptionPageLayoutFiltersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata-option/services/field-metadata-option-page-layout-filters-on-delete-side-effect-handler.service';
import { FieldMetadataOptionPageLayoutFiltersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata-option/services/field-metadata-option-page-layout-filters-on-update-side-effect-handler.service';
import { PageLayoutWidgetFilterBindingsOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/page-layout-widget/services/page-layout-widget-filter-bindings-on-update-side-effect-handler.service';
import { WorkflowVersionOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-version-on-update-side-effect-handler.service';
import { WorkflowVersionOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-version-on-create-side-effect-handler.service';
import { WorkflowVersionOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-version-on-delete-side-effect-handler.service';
import { WorkflowVersionDependenciesOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-dependencies-on-delete-side-effect-handler.service';
import { Module } from '@nestjs/common';

import { InboxChannelDependentsOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/inbox-channel/services/inbox-channel-dependents-on-delete-side-effect-handler.service';

import { FieldRelatedRecordPathsOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-related-record-paths-on-delete-side-effect-handler.service';
import { FieldRelationScopeViewFieldsOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-relation-scope-view-fields-on-delete-side-effect-handler.service';
import { FieldRelationTargetViewSortsOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-relation-target-view-sorts-on-delete-side-effect-handler.service';
import { FieldSearchFieldMetadataOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-search-field-metadata-on-create-side-effect-handler.service';
import { FieldSearchFieldMetadataOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-search-field-metadata-on-delete-side-effect-handler.service';
import { FieldIndexViewFieldOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-index-view-field-on-create-side-effect-handler.service';
import { FieldRecordFormWidgetOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-record-form-widget-on-create-side-effect-handler.service';
import { FieldRecordFormWidgetOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-record-form-widget-on-delete-side-effect-handler.service';
import { FieldRecordFormWidgetOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-record-form-widget-on-update-side-effect-handler.service';
import { FieldRecordPageViewFieldOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-record-page-view-field-on-create-side-effect-handler.service';
import { FieldSearchFieldMetadataOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-search-field-metadata-on-update-side-effect-handler.service';
import { FieldSystemViewFieldsOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-system-view-fields-on-delete-side-effect-handler.service';
import { FieldMorphRelationHeadOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-morph-relation-head-on-create-side-effect-handler.service';
import { FieldMorphRelationHeadOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-morph-relation-head-on-delete-side-effect-handler.service';
import { FieldUniqueBackingIndexOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-unique-backing-index-on-create-side-effect-handler.service';
import { FieldUniqueBackingIndexOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-unique-backing-index-on-delete-side-effect-handler.service';
import { FieldUniqueBackingIndexOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-unique-backing-index-on-update-side-effect-handler.service';
import { FieldValidationRulesOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-validation-rules-on-delete-side-effect-handler.service';
import { FieldValidationRulesOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-validation-rules-on-update-side-effect-handler.service';
import { ObjectIndexViewLabelIdentifierOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-index-view-label-identifier-on-update-side-effect-handler.service';
import { ObjectIndexViewOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-index-view-on-create-side-effect-handler.service';
import { ObjectNavigationCommandOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-navigation-command-on-create-side-effect-handler.service';
import { ObjectNavigationCommandOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-navigation-command-on-update-side-effect-handler.service';
import { ObjectRecordPageLabelIdentifierOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-record-page-label-identifier-on-update-side-effect-handler.service';
import { ObjectRecordFormOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-record-form-on-create-side-effect-handler.service';
import { ObjectRecordPageOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-record-page-on-create-side-effect-handler.service';
import { ObjectSearchVectorOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-search-vector-on-create-side-effect-handler.service';
import { ObjectSearchVectorOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-search-vector-on-update-side-effect-handler.service';
import { ObjectSystemFieldsOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-system-fields-on-create-side-effect-handler.service';
import { ObjectSystemRelationsOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-system-relations-on-create-side-effect-handler.service';
import { ObjectSystemRelationsOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-system-relations-on-update-side-effect-handler.service';
import { ObjectSystemSideEffectsOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-system-side-effects-on-delete-side-effect-handler.service';
import { ObjectRelatedRecordPathsOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-related-record-paths-on-delete-side-effect-handler.service';
import { ObjectValidationRulesOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/object-metadata/services/object-validation-rules-on-delete-side-effect-handler.service';
import { LogicFunctionTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/logic-function/services/logic-function-triggers-on-create-side-effect-handler.service';
import { LogicFunctionTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/logic-function/services/logic-function-triggers-on-update-side-effect-handler.service';
import { LogicFunctionTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/logic-function/services/logic-function-triggers-on-delete-side-effect-handler.service';
import { AgentTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/agent/services/agent-triggers-on-create-side-effect-handler.service';
import { AgentTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/agent/services/agent-triggers-on-update-side-effect-handler.service';
import { AgentTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/agent/services/agent-triggers-on-delete-side-effect-handler.service';
import { WorkflowTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-triggers-on-create-side-effect-handler.service';
import { WorkflowTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-triggers-on-update-side-effect-handler.service';
import { WorkflowTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-triggers-on-delete-side-effect-handler.service';
import { WorkflowVersionTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-create-side-effect-handler.service';
import { WorkflowVersionTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-update-side-effect-handler.service';
import { WorkflowVersionTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-delete-side-effect-handler.service';

@Module({
  providers: [
    LogicFunctionTriggersOnCreateSideEffectHandlerService,
    LogicFunctionTriggersOnUpdateSideEffectHandlerService,
    LogicFunctionTriggersOnDeleteSideEffectHandlerService,
    AgentTriggersOnCreateSideEffectHandlerService,
    AgentTriggersOnUpdateSideEffectHandlerService,
    AgentTriggersOnDeleteSideEffectHandlerService,
    InboxChannelDependentsOnDeleteSideEffectHandlerService,
    WorkflowVersionOnUpdateSideEffectHandlerService,
    WorkflowVersionOnCreateSideEffectHandlerService,
    WorkflowVersionOnDeleteSideEffectHandlerService,
    WorkflowVersionDependenciesOnDeleteSideEffectHandlerService,
    WorkflowTriggersOnCreateSideEffectHandlerService,
    WorkflowTriggersOnUpdateSideEffectHandlerService,
    WorkflowTriggersOnDeleteSideEffectHandlerService,
    WorkflowVersionTriggersOnCreateSideEffectHandlerService,
    WorkflowVersionTriggersOnUpdateSideEffectHandlerService,
    WorkflowVersionTriggersOnDeleteSideEffectHandlerService,
    FieldMorphRelationHeadOnCreateSideEffectHandlerService,
    FieldMorphRelationHeadOnDeleteSideEffectHandlerService,
    FieldUniqueBackingIndexOnCreateSideEffectHandlerService,
    FieldUniqueBackingIndexOnUpdateSideEffectHandlerService,
    FieldUniqueBackingIndexOnDeleteSideEffectHandlerService,
    FieldSearchFieldMetadataOnCreateSideEffectHandlerService,
    FieldSearchFieldMetadataOnDeleteSideEffectHandlerService,
    FieldSearchFieldMetadataOnUpdateSideEffectHandlerService,
    FieldIndexViewFieldOnCreateSideEffectHandlerService,
    FieldRecordPageViewFieldOnCreateSideEffectHandlerService,
    FieldRecordFormWidgetOnCreateSideEffectHandlerService,
    FieldRecordFormWidgetOnDeleteSideEffectHandlerService,
    FieldRecordFormWidgetOnUpdateSideEffectHandlerService,
    FieldSystemViewFieldsOnDeleteSideEffectHandlerService,
    FieldValidationRulesOnUpdateSideEffectHandlerService,
    FieldValidationRulesOnDeleteSideEffectHandlerService,
    FieldRelatedRecordPathsOnDeleteSideEffectHandlerService,
    FieldRelationScopeViewFieldsOnDeleteSideEffectHandlerService,
    FieldRelationTargetViewSortsOnDeleteSideEffectHandlerService,
    ObjectSystemFieldsOnCreateSideEffectHandlerService,
    ObjectIndexViewOnCreateSideEffectHandlerService,
    ObjectRecordPageOnCreateSideEffectHandlerService,
    ObjectNavigationCommandOnCreateSideEffectHandlerService,
    ObjectNavigationCommandOnUpdateSideEffectHandlerService,
    ObjectRecordFormOnCreateSideEffectHandlerService,
    ObjectSystemRelationsOnCreateSideEffectHandlerService,
    ObjectSystemRelationsOnUpdateSideEffectHandlerService,
    ObjectSearchVectorOnCreateSideEffectHandlerService,
    ObjectSearchVectorOnUpdateSideEffectHandlerService,
    ObjectIndexViewLabelIdentifierOnUpdateSideEffectHandlerService,
    ObjectRecordPageLabelIdentifierOnUpdateSideEffectHandlerService,
    ObjectSystemSideEffectsOnDeleteSideEffectHandlerService,
    ObjectValidationRulesOnDeleteSideEffectHandlerService,
    ObjectRelatedRecordPathsOnDeleteSideEffectHandlerService,
    PageLayoutWidgetFilterBindingsOnUpdateSideEffectHandlerService,
    FieldMetadataOptionPageLayoutFiltersOnUpdateSideEffectHandlerService,
    FieldMetadataOptionPageLayoutFiltersOnDeleteSideEffectHandlerService,
  ],
})
export class MetadataSideEffectHandlersModule {}
