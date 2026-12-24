import { fn } from 'storybook/test'
import { ApiMock, ApiMocks, ApiRequest, isApiError, isApiLoading, never } from '../storyApi'

// Stands in for config/api (see main.ts): nothing leaves the browser. Each story lists the responses it needs in
// `parameters.api`, keyed by method and path (`'POST /PushToken/RegisterPushToken'`), and preview.tsx hands them in
// here. A request with no response listed is a 404, so a story shows what it would without the API.
// The result has the same shape as the real registerPushToken: an HTTP failure is `HTTP <status>: <body>`.

let mocks: ApiMocks = {}

/** Every request a component made, for a story's play function: `expect(apiCalls).toHaveBeenCalledWith('POST', '/PushToken/...', body)` */
export const apiCalls = fn().mockName('api')

export const setApiMocks = (next: ApiMocks | undefined) => {
  mocks = Object.fromEntries(Object.entries(next ?? {}).map(([key, value]) => [key.toLowerCase(), value]))
}

export const API_CONFIG = {
  BASE_URL: 'https://commssenderapi.example/api',
  API_KEY: 'story-api-key',
  ENDPOINTS: {
    REGISTER_PUSH_TOKEN: '/PushToken/RegisterPushToken',
  },
}

async function respond(method: string, endpoint: string, body: unknown): Promise<{ success: boolean, error?: string }> {
  apiCalls(method, endpoint, body)
  const mock: ApiMock | undefined = mocks[`${method} ${endpoint}`.toLowerCase()]

  if (mock === undefined) {
    return { success: false, error: `HTTP 404: No story response for ${method} ${endpoint}` }
  }

  const request: ApiRequest = { method, endpoint, body }
  const value = typeof mock === 'function' ? await mock(request) : mock

  if (isApiLoading(value)) {
    return never()
  }

  if (isApiError(value)) {
    return { success: false, error: `HTTP ${value.status}: ${value.message}` }
  }

  return { success: true }
}

export const registerPushToken = (pushToken: string) => respond('POST', API_CONFIG.ENDPOINTS.REGISTER_PUSH_TOKEN, pushToken)
