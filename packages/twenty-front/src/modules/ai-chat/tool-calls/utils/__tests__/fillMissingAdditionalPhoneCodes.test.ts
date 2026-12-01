import { fillMissingAdditionalPhoneCodes } from '@/ai-chat/tool-calls/utils/fillMissingAdditionalPhoneCodes';

describe('fillMissingAdditionalPhoneCodes', () => {
  it('gives additional phones sent with only a number empty country and calling codes', () => {
    expect(
      fillMissingAdditionalPhoneCodes({
        primaryPhoneNumber: '612345678',
        additionalPhones: [{ number: '+14155552671' }],
      }),
    ).toEqual({
      primaryPhoneNumber: '612345678',
      additionalPhones: [
        { number: '+14155552671', countryCode: '', callingCode: '' },
      ],
    });
  });

  it('keeps the codes an additional phone already has', () => {
    expect(
      fillMissingAdditionalPhoneCodes({
        additionalPhones: [
          { number: '612345678', countryCode: 'FR', callingCode: '+33' },
        ],
      }),
    ).toEqual({
      additionalPhones: [
        { number: '612345678', countryCode: 'FR', callingCode: '+33' },
      ],
    });
  });

  it('leaves phones without additional phones as they are', () => {
    const phonesValue = {
      primaryPhoneNumber: '612345678',
      additionalPhones: null,
    };

    expect(fillMissingAdditionalPhoneCodes(phonesValue)).toBe(phonesValue);
  });
});
