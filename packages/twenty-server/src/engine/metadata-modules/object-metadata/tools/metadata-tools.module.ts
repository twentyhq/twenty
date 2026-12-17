import { Module } from '@nestjs/common';

import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import { FieldMetadataModule } from 'src/engine/metadata-modules/field-metadata/field-metadata.module';
import { CreateFieldsTool } from 'src/engine/metadata-modules/field-metadata/tools/create-fields.tool';
import { DeleteFieldTool } from 'src/engine/metadata-modules/field-metadata/tools/delete-field.tool';
import { ListFieldsTool } from 'src/engine/metadata-modules/field-metadata/tools/list-fields.tool';
import { UpdateFieldsTool } from 'src/engine/metadata-modules/field-metadata/tools/update-fields.tool';
import { CreateObjectsTool } from 'src/engine/metadata-modules/object-metadata/tools/create-objects.tool';
import { DeleteObjectTool } from 'src/engine/metadata-modules/object-metadata/tools/delete-object.tool';
import { ListObjectsTool } from 'src/engine/metadata-modules/object-metadata/tools/list-objects.tool';
import { UpdateObjectsTool } from 'src/engine/metadata-modules/object-metadata/tools/update-objects.tool';
import { ValidateFormulaExpressionTool } from 'src/engine/metadata-modules/field-metadata/tools/validate-formula-expression.tool';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { ObjectMetadataModule } from 'src/engine/metadata-modules/object-metadata/object-metadata.module';
import { MetadataToolIdentifierService } from 'src/engine/metadata-modules/object-metadata/tools/services/metadata-tool-identifier.service';
import { CreateValidationRuleTool } from 'src/engine/metadata-modules/validation-rule/tools/create-validation-rule.tool';
import { DeleteValidationRuleTool } from 'src/engine/metadata-modules/validation-rule/tools/delete-validation-rule.tool';
import { ListValidationRulesTool } from 'src/engine/metadata-modules/validation-rule/tools/list-validation-rules.tool';
import { UpdateValidationRuleTool } from 'src/engine/metadata-modules/validation-rule/tools/update-validation-rule.tool';
import { ValidateValidationRuleExpressionTool } from 'src/engine/metadata-modules/validation-rule/tools/validate-validation-rule-expression.tool';
import { ValidationRuleModule } from 'src/engine/metadata-modules/validation-rule/validation-rule.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ObjectMetadataModule,
    FieldMetadataModule,
    ValidationRuleModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    WorkspaceCacheModule,
  ],
  providers: [
    MetadataReferenceResolverService,
    MetadataToolIdentifierService,
    ListObjectsTool,
    CreateObjectsTool,
    UpdateObjectsTool,
    DeleteObjectTool,
    ListFieldsTool,
    CreateFieldsTool,
    UpdateFieldsTool,
    DeleteFieldTool,
    ValidateFormulaExpressionTool,
    ListValidationRulesTool,
    ValidateValidationRuleExpressionTool,
    CreateValidationRuleTool,
    UpdateValidationRuleTool,
    DeleteValidationRuleTool,
  ],
})
export class MetadataToolsModule {}
