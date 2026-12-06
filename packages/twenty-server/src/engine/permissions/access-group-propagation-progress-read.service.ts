/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { RecordAccessGroupPlanService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan.service';
import { type AccessGroupPropagationProgress } from 'src/engine/permissions/internal/access-group/types/access-group-propagation-progress.type';

@Injectable()
export class AccessGroupPropagationProgressReadService {
  constructor(
    private readonly recordAccessGroupPlanService: RecordAccessGroupPlanService,
  ) {}

  findProgress(workspaceId: string): Promise<AccessGroupPropagationProgress> {
    return this.recordAccessGroupPlanService.findProgress(workspaceId);
  }
}
