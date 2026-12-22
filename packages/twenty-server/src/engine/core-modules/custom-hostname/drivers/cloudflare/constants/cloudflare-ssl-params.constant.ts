/* @license Enterprise */
import { type CustomHostnameCreateParams } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

export const CLOUDFLARE_SSL_PARAMS: CustomHostnameCreateParams['ssl'] = {
  method: 'txt',
  type: 'dv',
  settings: {
    http2: 'on',
    min_tls_version: '1.2',
    tls_1_3: 'on',
    ciphers: ['ECDHE-RSA-AES128-GCM-SHA256', 'AES128-SHA'],
    early_hints: 'on',
  },
  bundle_method: 'ubiquitous',
  wildcard: false,
};
