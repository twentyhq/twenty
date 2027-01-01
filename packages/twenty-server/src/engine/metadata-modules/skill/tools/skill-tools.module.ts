import { Module } from '@nestjs/common';

import { SkillModule } from 'src/engine/metadata-modules/skill/skill.module';
import { CreateSkillTool } from 'src/engine/metadata-modules/skill/tools/create-skill.tool';
import { DeleteSkillTool } from 'src/engine/metadata-modules/skill/tools/delete-skill.tool';
import { GetSkillTool } from 'src/engine/metadata-modules/skill/tools/get-skill.tool';
import { UpdateSkillTool } from 'src/engine/metadata-modules/skill/tools/update-skill.tool';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [SkillModule, PermissionsModule],
  providers: [GetSkillTool, CreateSkillTool, UpdateSkillTool, DeleteSkillTool],
})
export class SkillToolsModule {}
