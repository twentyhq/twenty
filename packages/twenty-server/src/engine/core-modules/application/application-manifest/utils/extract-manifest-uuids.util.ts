import { type Manifest } from 'twenty-shared/application';

const UUID_PATTERN =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

export const extractManifestUuids = (manifest: Manifest): Set<string> =>
  new Set(JSON.stringify(manifest).toLowerCase().match(UUID_PATTERN) ?? []);
