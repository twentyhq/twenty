/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { AccessGroupComputePlanService } from 'src/engine/permissions/internal/access-group/services/access-group-compute-plan.service';
import { type AccessGroupPropagationProgress } from 'src/engine/permissions/internal/access-group/types/access-group-propagation-progress.type';

@Injectable()
export class AccessGroupPropagationProgressReadService {
  constructor(
    private readonly accessGroupComputePlanService: AccessGroupComputePlanService,
  ) {}

  findProgress(workspaceId: string): Promise<AccessGroupPropagationProgress> {
    return this.accessGroupComputePlanService.findProgress(workspaceId);
  }
}
