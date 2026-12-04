import { removeIframeMediaApprovalsForOrigin } from '@/media-access/utils/removeIframeMediaApprovalsForOrigin';

const PHONE_APPROVAL = {
  origin: 'https://phone.example.com',
  microphone: true,
  camera: false,
};

const VIDEO_APPROVAL = {
  origin: 'https://video.example.com',
  microphone: true,
  camera: true,
};

describe('removeIframeMediaApprovalsForOrigin', () => {
  it('removes every approval for the origin and keeps the others', () => {
    expect(
      removeIframeMediaApprovalsForOrigin({
        approvals: {
          'application:phone|https://phone.example.com': PHONE_APPROVAL,
          'workspace-widget:phone|https://phone.example.com': PHONE_APPROVAL,
          'application:video|https://video.example.com': VIDEO_APPROVAL,
        },
        origin: PHONE_APPROVAL.origin,
      }),
    ).toEqual({
      'application:video|https://video.example.com': VIDEO_APPROVAL,
    });
  });
});
