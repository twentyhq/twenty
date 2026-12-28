import { type ApplicationApplyStep } from 'src/engine/core-modules/application/application-development/enums/application-apply-step.enum';
import { type InstalledApplicationChange } from 'src/engine/core-modules/application/application-manifest/types/installed-application-change.type';

export type ApplicationApplyProgress = {
  step: ApplicationApplyStep;
  percentage?: number;
  currentApplicationChange?: InstalledApplicationChange;
};
