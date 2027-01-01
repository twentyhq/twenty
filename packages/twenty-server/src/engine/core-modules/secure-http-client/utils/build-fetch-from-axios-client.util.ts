import { type AxiosInstance, type AxiosResponse, isAxiosError } from 'axios';
import { isDefined } from 'twenty-shared/utils';

const NULL_BODY_STATUSES = new Set([204, 205, 304]);

const sendWithAxios = async (
  client: AxiosInstance,
  request: Request,
): Promise<AxiosResponse> => {
  try {
    return await client.request({
      url: request.url,
      method: request.method,
      // false stops axios from adding its own type when the request has none
      headers: {
        'content-type': false,
        ...Object.fromEntries(request.headers),
      },
      data: isDefined(request.body)
        ? Buffer.from(await request.arrayBuffer())
        : undefined,
      responseType: 'arraybuffer',
      ...(request.redirect === 'manual' && { maxRedirects: 0 }),
    });
  } catch (error) {
    // Caught here rather than through validateStatus, so the client still logs HTTP errors as errors
    if (isAxiosError(error) && isDefined(error.response)) {
      return error.response;
    }

    throw error;
  }
};

export const buildFetchFromAxiosClient =
  (client: AxiosInstance): typeof globalThis.fetch =>
  async (input, init) => {
    const { status, statusText, headers, data } = await sendWithAxios(
      client,
      new Request(input, init),
    );

    const responseHeaders = new Headers();

    for (const [name, value] of Object.entries(headers)) {
      for (const singleValue of [value].flat()) {
        responseHeaders.append(name, String(singleValue));
      }
    }

    return new Response(NULL_BODY_STATUSES.has(status) ? null : data, {
      status,
      statusText,
      headers: responseHeaders,
    });
  };
