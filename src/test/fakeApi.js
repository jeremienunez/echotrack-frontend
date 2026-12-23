// Fausse couche HTTP des tests : elle remplace le transport d'axios, donc aucune requête ne sort.
// Les routes et les formes de réponse suivent celles de echo-track-backend.
import { AxiosError } from 'axios';
import api from '../services/api';

const STATUS_TEXT = { 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 500: 'Internal Server Error' };

export const reply = (status, data) => ({ status, data });

export const replyError = (status, message) => reply(status, { statusCode: status, message, error: STATUS_TEXT[status] });

export const NETWORK_DOWN = Symbol('réseau coupé');

// routes : { 'POST /auth/login': reply(200, {...}) | ({ body, token }) => reply(...) | NETWORK_DOWN }
export const installFakeApi = (routes) => {
  const calls = [];

  api.defaults.adapter = async (config) => {
    const key = `${config.method.toUpperCase()} ${config.url}`;
    const call = {
      key,
      url: `${config.baseURL}${config.url}`,
      body: config.data ? JSON.parse(config.data) : undefined,
      params: config.params,
      authorization: config.headers.get('Authorization') ?? null,
    };
    calls.push(call);

    const route = routes[key] ?? replyError(404, `Cannot ${key}`);
    if (route === NETWORK_DOWN) {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config, {});
    }

    const { status, data } = typeof route === 'function' ? await route(call) : route;
    const response = { status, data, statusText: STATUS_TEXT[status] ?? 'OK', headers: {}, config };
    if (status >= 400) {
      throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_REQUEST, config, {}, response);
    }
    return response;
  };

  return calls;
};
