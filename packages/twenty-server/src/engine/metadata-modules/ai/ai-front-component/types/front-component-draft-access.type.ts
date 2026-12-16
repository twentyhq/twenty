import { type FrontComponentDraftOrigin } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft-origin.type';

export type FrontComponentDraftAccess =
  | { action: 'preview' }
  | {
      origin: FrontComponentDraftOrigin;
      action: 'read' | 'revise' | 'publish';
    };
