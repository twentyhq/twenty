import { rewriteSingleResponseHref } from 'src/modules/calendar/calendar-event-import-manager/drivers/caldav/utils/rewrite-single-response-href.util';

const PRINCIPAL_URL = 'https://example.com:2080/principals/user@example.com/';

const homeSetMultistatus = (
  responseHref: string,
) => `<?xml version="1.0" encoding="UTF-8"?>
<D:multistatus xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav">
  <D:response>
    <D:href>${responseHref}</D:href>
    <D:propstat>
      <D:prop>
        <C:calendar-home-set>
          <D:href>/calendars/user@example.com/</D:href>
        </C:calendar-home-set>
      </D:prop>
      <D:status>HTTP/1.1 200 OK</D:status>
    </D:propstat>
  </D:response>
</D:multistatus>`;

describe('rewriteSingleResponseHref', () => {
  it('points the cPanel root href at the requested principal and keeps the home set', () => {
    expect(
      rewriteSingleResponseHref({
        multistatus: homeSetMultistatus('/'),
        requestUrl: PRINCIPAL_URL,
      }),
    ).toBe(homeSetMultistatus('/principals/user@example.com/'));
  });

  it('leaves a response that already names the requested resource untouched', () => {
    const multistatus = homeSetMultistatus(
      'https://example.com:2080/principals/user@example.com',
    );

    expect(
      rewriteSingleResponseHref({ multistatus, requestUrl: PRINCIPAL_URL }),
    ).toBe(multistatus);
  });

  it('leaves a multi-resource answer untouched since its hrefs are meaningful', () => {
    const multistatus = `<d:multistatus xmlns:d="DAV:">
  <d:response><d:href>/</d:href></d:response>
  <d:response><d:href>/other/</d:href></d:response>
</d:multistatus>`;

    expect(
      rewriteSingleResponseHref({ multistatus, requestUrl: PRINCIPAL_URL }),
    ).toBe(multistatus);
  });
});
