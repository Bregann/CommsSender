// What a story can answer an API request with, in `parameters.api`:
//   'POST /PushToken/RegisterPushToken': null                          success
//   'POST /PushToken/RegisterPushToken': apiError(400, 'Bad token')    a failed request, with its message
//   'POST /PushToken/RegisterPushToken': apiLoading                    a request that never finishes
//   'POST /PushToken/RegisterPushToken': (request) => ...              worked out from the request
// Keys are matched without regard to case.
//
// What the phone says, in `parameters.device` (everything is optional; the default is a phone that already allows
// notifications and gets a push token straight away):
//   isDevice: false                       a simulator or emulator
//   permission: 'denied'                  what the phone has already been told
//   permissionAnswer: 'granted'           what the person answers when asked (only asked if permission isn't granted)
//   pushToken: 'ExponentPushToken[...]'   the token Expo hands out, or apiLoading / apiError(...) to keep it waiting or fail
//   projectId: null                       app.json without an EAS project ID

export interface ApiRequest {
  method: string
  endpoint: string
  body: unknown
}

interface ApiErrorValue {
  kind: 'apiError'
  status: number
  message: string
}

const loading = { kind: 'apiLoading' } as const

export type ApiValue = unknown
export type ApiMock = ApiValue | ((_request: ApiRequest) => ApiValue | Promise<ApiValue>)
export type ApiMocks = Record<string, ApiMock>

export type PermissionStatus = 'granted' | 'denied' | 'undetermined'

export interface StoryDevice {
  isDevice?: boolean
  permission?: PermissionStatus
  permissionAnswer?: PermissionStatus
  pushToken?: string | typeof loading | ApiErrorValue
  projectId?: string | null
}

export const storyPushToken = 'ExponentPushToken[xXxStoryTokenxXx]'

export const apiLoading = loading

export const apiError = (status: number, message: string): ApiErrorValue => ({ kind: 'apiError', status, message })

export const isApiError = (value: unknown): value is ApiErrorValue =>
  typeof value === 'object' && value !== null && (value as { kind?: string }).kind === 'apiError'

// By its kind, not by identity: Storybook deep-merges a story's parameters into its meta's, so a story that overrides a
// meta-level response with apiLoading gets a copy of it
export const isApiLoading = (value: unknown): value is typeof loading =>
  typeof value === 'object' && value !== null && (value as { kind?: string }).kind === 'apiLoading'

export const never = <T>() => new Promise<T>(() => undefined)
