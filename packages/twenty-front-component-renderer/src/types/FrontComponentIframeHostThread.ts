import { type ThreadMessagePort } from '@quilted/threads';

import { type FrontComponentIframeExports } from '@/types/FrontComponentIframeExports';
import { type FrontComponentIframeHostThreadExports } from '@/types/FrontComponentIframeHostThreadExports';

export type FrontComponentIframeHostThread = ThreadMessagePort<
  FrontComponentIframeHostThreadExports,
  FrontComponentIframeExports
>;
