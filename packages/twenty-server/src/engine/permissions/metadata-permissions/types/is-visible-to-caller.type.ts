import { type VisibilityCandidate } from 'src/engine/permissions/metadata-permissions/types/visibility-candidate.type';

export type IsVisibleToCaller = (candidate: VisibilityCandidate) => boolean;
