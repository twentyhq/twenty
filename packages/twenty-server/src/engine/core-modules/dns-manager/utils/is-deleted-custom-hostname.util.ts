import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

export const isDeletedCustomHostname = (
  customHostname: Pick<CustomHostnameListResponse, 'status'>,
): boolean =>
  customHostname.status === 'deleted' ||
  customHostname.status === 'pending_deletion';
