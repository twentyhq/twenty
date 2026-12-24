import { type AxiosTransformer } from '@lifeomic/axios-fetch';
import { isDefined } from 'twenty-shared/utils';

export const omitContentTypeWithoutBody: AxiosTransformer = (
  config,
  _input,
  init,
) =>
  isDefined(init?.body) || new Headers(init?.headers).has('content-type')
    ? config
    : { ...config, headers: { ...config.headers, 'content-type': false } };
