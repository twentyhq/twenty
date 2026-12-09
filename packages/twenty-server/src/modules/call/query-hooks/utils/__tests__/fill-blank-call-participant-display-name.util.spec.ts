import { fillBlankCallParticipantDisplayName } from 'src/modules/call/query-hooks/utils/fill-blank-call-participant-display-name.util';

describe('fillBlankCallParticipantDisplayName', () => {
  it('labels a participant with no name by its phone number', () => {
    expect(
      fillBlankCallParticipantDisplayName([
        { handle: '+33612345678' },
        { handle: '+33612345678', displayName: null },
        { handle: '+33612345678', displayName: '   ' },
      ]),
    ).toEqual([
      { handle: '+33612345678', displayName: '+33612345678' },
      { handle: '+33612345678', displayName: '+33612345678' },
      { handle: '+33612345678', displayName: '+33612345678' },
    ]);
  });

  it('keeps the name a client provides', () => {
    expect(
      fillBlankCallParticipantDisplayName([
        { handle: '+15551234567', displayName: 'Mark Young' },
      ]),
    ).toEqual([{ handle: '+15551234567', displayName: 'Mark Young' }]);
  });

  it('leaves the name empty when the number is withheld', () => {
    expect(
      fillBlankCallParticipantDisplayName([
        { role: 'FROM' },
        { handle: '', displayName: null },
      ]),
    ).toEqual([{ role: 'FROM' }, { handle: '', displayName: null }]);
  });
});
