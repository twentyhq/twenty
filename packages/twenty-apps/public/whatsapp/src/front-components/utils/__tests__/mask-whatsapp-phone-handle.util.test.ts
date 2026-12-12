import { describe, expect, it } from 'vitest';

import { maskWhatsappPhoneHandle } from 'src/front-components/utils/mask-whatsapp-phone-handle.util';

describe('maskWhatsappPhoneHandle', () => {
  it.each([
    ['+33612345225', '+336*****225'],
    ['+14155552671', '+141*****671'],
  ])('masks %s as %s', (handle, maskedHandle) => {
    expect(maskWhatsappPhoneHandle(handle)).toBe(maskedHandle);
  });

  it('leaves a handle too short to mask unchanged', () => {
    expect(maskWhatsappPhoneHandle('+123456')).toBe('+123456');
  });
});
