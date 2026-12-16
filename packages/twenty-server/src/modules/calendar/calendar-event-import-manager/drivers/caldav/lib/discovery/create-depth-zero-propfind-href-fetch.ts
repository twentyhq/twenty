import { rewriteSingleResponseHref } from 'src/modules/calendar/calendar-event-import-manager/drivers/caldav/utils/rewrite-single-response-href.util';

// cPanel's cpdavd answers Depth: 0 PROPFINDs with href "/", which tsdav rejects (RFC 4918 §9.1 ties it to the request URI).
export const createDepthZeroPropfindHrefFetch =
  (baseFetch: typeof globalThis.fetch): typeof globalThis.fetch =>
  async (input, init) => {
    const response = await baseFetch(input, init);

    if (
      init?.method !== 'PROPFIND' ||
      new Headers(init.headers).get('Depth') !== '0' ||
      response.status !== 207
    ) {
      return response;
    }

    const requestUrl = input instanceof Request ? input.url : input.toString();
    const multistatus = await response.clone().text();
    const rewrittenMultistatus = rewriteSingleResponseHref({
      multistatus,
      requestUrl,
    });

    if (rewrittenMultistatus === multistatus) {
      return response;
    }

    const headers = new Headers(response.headers);

    headers.delete('Content-Length');

    return new Response(rewrittenMultistatus, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };
