import { Field, ObjectType } from '@nestjs/graphql';

import { WorkspaceTypeConversionBlocker } from 'src/engine/core-modules/workspace-type-conversion/enums/workspace-type-conversion-blocker.enum';

@ObjectType('WorkspaceTypeConversionEligibility')
export class WorkspaceTypeConversionEligibilityDTO {
  @Field(() => Boolean)
  canConvert: boolean;

  @Field(() => [WorkspaceTypeConversionBlocker])
  blockers: WorkspaceTypeConversionBlocker[];
}
