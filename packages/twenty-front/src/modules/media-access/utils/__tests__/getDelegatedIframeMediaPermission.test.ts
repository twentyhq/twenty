import { getDelegatedIframeMediaPermission } from '@/media-access/utils/getDelegatedIframeMediaPermission';

const MICROPHONE_PERMISSION = {
  origin: 'https://phone.example.com',
  microphone: true,
  camera: false,
};

const MICROPHONE_AND_CAMERA_PERMISSION = {
  ...MICROPHONE_PERMISSION,
  camera: true,
};

describe('getDelegatedIframeMediaPermission', () => {
  it('returns null before the user enables media access', () => {
    expect(
      getDelegatedIframeMediaPermission({
        activatedPermission: null,
        grantedPermission: MICROPHONE_PERMISSION,
        permission: MICROPHONE_PERMISSION,
      }),
    ).toBeNull();
  });

  it('keeps the activated permission while it is still granted', () => {
    expect(
      getDelegatedIframeMediaPermission({
        activatedPermission: MICROPHONE_PERMISSION,
        grantedPermission: MICROPHONE_AND_CAMERA_PERMISSION,
        permission: MICROPHONE_AND_CAMERA_PERMISSION,
      }),
    ).toEqual(MICROPHONE_PERMISSION);
  });

  it('delegates only what an iframe requests from a wider approval', () => {
    expect(
      getDelegatedIframeMediaPermission({
        activatedPermission: MICROPHONE_AND_CAMERA_PERMISSION,
        grantedPermission: MICROPHONE_AND_CAMERA_PERMISSION,
        permission: MICROPHONE_PERMISSION,
      }),
    ).toEqual(MICROPHONE_PERMISSION);
  });

  it('drops the activated permission once it is revoked', () => {
    expect(
      getDelegatedIframeMediaPermission({
        activatedPermission: MICROPHONE_PERMISSION,
        grantedPermission: null,
        permission: null,
      }),
    ).toBeNull();
  });

  it('drops the activated permission when one capability is revoked', () => {
    expect(
      getDelegatedIframeMediaPermission({
        activatedPermission: MICROPHONE_AND_CAMERA_PERMISSION,
        grantedPermission: MICROPHONE_PERMISSION,
        permission: MICROPHONE_PERMISSION,
      }),
    ).toBeNull();
  });
});
