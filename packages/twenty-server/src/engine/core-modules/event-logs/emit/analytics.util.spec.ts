import { type TrackEventName } from 'src/engine/core-modules/event-logs/emit/events.type';

import { makePageview, makeTrackEvent } from './analytics.util';

describe('makePageview', () => {
  it('should create a pageview with default properties when none are provided', () => {
    const result = makePageview('test-page');

    expect(result.name).toBe('test-page');
    expect(result.type).toBe('page');
    expect(result.properties).toEqual({
      href: '',
      locale: '',
      pathname: '',
      referrer: '',
      sessionId: '',
      timeZone: '',
      userAgent: '',
    });
    expect(result.timestamp).toBeDefined();
    expect(result.version).toBe('1');
  });

  it('should create a pageview with provided properties and fill in defaults for missing ones', () => {
    const providedProperties = {
      href: 'https://example.com',
      sessionId: 'test-session-id',
    };

    const result = makePageview('test-page', providedProperties);

    expect(result.name).toBe('test-page');
    expect(result.type).toBe('page');
    expect(result.properties).toEqual({
      href: 'https://example.com',
      locale: '',
      pathname: '',
      referrer: '',
      sessionId: 'test-session-id',
      timeZone: '',
      userAgent: '',
    });
    expect(result.timestamp).toBeDefined();
    expect(result.version).toBe('1');
  });

  it('should handle empty properties object', () => {
    const result = makePageview('test-page', {});

    expect(result.name).toBe('test-page');
    expect(result.type).toBe('page');
    expect(result.properties.sessionId).toBe('');
    expect(result.properties.href).toBe('');
  });
});

describe('makeTrackEvent', () => {
  it('should keep the event name and its properties', () => {
    expect(
      makeTrackEvent('AuthSession', { action: 'user_signed_in' }),
    ).toMatchObject({
      type: 'track',
      event: 'AuthSession',
      properties: { action: 'user_signed_in' },
      version: '1',
    });
  });

  it.each([
    ['a value outside the allowed ones', { action: 'unknown' }],
    ['a missing required property', {}],
    ['an unknown property', { action: 'user_signed_in', other: 'value' }],
  ])('should reject %s', (_description, properties) => {
    expect(() => makeTrackEvent('AuthSession', properties as never)).toThrow();
  });

  it.each(['Unknown Event', 'constructor'])(
    'should reject the undeclared event %s',
    (event) => {
      expect(() =>
        makeTrackEvent(event as TrackEventName, {} as never),
      ).toThrow(`Schema for event ${event} is not implemented`);
    },
  );
});
