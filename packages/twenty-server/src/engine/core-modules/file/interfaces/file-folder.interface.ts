import { registerEnumType } from '@nestjs/graphql';

import {
  CORE_PICTURE_MIME_TYPES,
  EMAIL_IMAGE_MIME_TYPES,
} from 'twenty-shared/constants';
import { FileFolder } from 'twenty-shared/types';

registerEnumType(FileFolder, {
  name: 'FileFolder',
});

export const ANY_MIME_TYPE = 'any' as const;

export type FileFolderConfig = {
  ignoreExpirationToken: boolean;
  cacheControl: string | null;
  allowedMimeTypes: readonly string[] | typeof ANY_MIME_TYPE;
  isExemptFromStorageLimit: boolean;
};

export const IMMUTABLE_FILE_CACHE_CONTROL = 'private, max-age=86400, immutable';

export const PUBLIC_ASSET_CACHE_CONTROL = 'public, max-age=3600';

// A cached copy would 403 once the signature expires or leak a live presigned URL.
export const PRESIGNED_URL_NO_STORE_CACHE_CONTROL = 'private, no-store';

export const fileFolderConfigs: Record<FileFolder, FileFolderConfig> = {
  [FileFolder.RecordExport]: {
    ignoreExpirationToken: false,
    cacheControl: 'private, no-store',
    allowedMimeTypes: ['text/csv'],
    isExemptFromStorageLimit: false,
  },
  [FileFolder.CorePicture]: {
    ignoreExpirationToken: true,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: CORE_PICTURE_MIME_TYPES,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.AgentChat]: {
    ignoreExpirationToken: false,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.BuiltLogicFunction]: {
    ignoreExpirationToken: false,
    cacheControl: null,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.BuiltFrontComponent]: {
    ignoreExpirationToken: false,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.PublicAsset]: {
    ignoreExpirationToken: true,
    cacheControl: PUBLIC_ASSET_CACHE_CONTROL,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.Source]: {
    ignoreExpirationToken: false,
    cacheControl: null,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.FilesField]: {
    ignoreExpirationToken: false,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.Dependencies]: {
    ignoreExpirationToken: false,
    cacheControl: null,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.Workflow]: {
    ignoreExpirationToken: false,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.EmailAttachment]: {
    ignoreExpirationToken: false,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.EmailImage]: {
    ignoreExpirationToken: true,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: EMAIL_IMAGE_MIME_TYPES,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.AppTarball]: {
    ignoreExpirationToken: false,
    cacheControl: null,
    allowedMimeTypes: ['application/gzip'],
    isExemptFromStorageLimit: false,
  },
  [FileFolder.GeneratedSdkClient]: {
    ignoreExpirationToken: false,
    cacheControl: null,
    allowedMimeTypes: ANY_MIME_TYPE,
    // The server regenerates it on its own; a full workspace must not stop its apps from running.
    isExemptFromStorageLimit: true,
  },
  [FileFolder.Dpa]: {
    ignoreExpirationToken: false,
    cacheControl: IMMUTABLE_FILE_CACHE_CONTROL,
    allowedMimeTypes: ANY_MIME_TYPE,
    isExemptFromStorageLimit: false,
  },
  [FileFolder.WorkspaceDataExport]: {
    ignoreExpirationToken: false,
    cacheControl: 'private, no-store',
    allowedMimeTypes: ['application/zip', 'text/csv', 'application/json'],
    isExemptFromStorageLimit: false,
  },
};
