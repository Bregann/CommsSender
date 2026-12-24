import { fn } from 'storybook/test'
import { isApiError, isApiLoading, never, storyPushToken } from '../storyApi'
import { storyDevice } from './device'

// Stands in for 'expo-notifications': no permission prompt and no Expo push service. The story's `parameters.device`
// says what the phone allows and which token it gets, and `receiveNotification` delivers a notification from a play
// function, as if the API had sent one.

export enum AndroidImportance {
  UNKNOWN = 0,
  UNSPECIFIED = 1,
  NONE = 2,
  MIN = 3,
  LOW = 4,
  DEFAULT = 5,
  HIGH = 6,
  MAX = 7,
}

interface StoryNotification {
  request: { identifier: string, content: Record<string, unknown> }
  date: number
}

type Listener = (_notification: StoryNotification) => void

let received: Listener[] = []

export const setNotificationHandler = fn().mockName('Notifications.setNotificationHandler')
export const setNotificationChannelAsync = fn(async () => null).mockName('Notifications.setNotificationChannelAsync')

export const getPermissionsAsync = fn(async () => ({ status: storyDevice().permission ?? 'granted' }))
  .mockName('Notifications.getPermissionsAsync')

export const requestPermissionsAsync = fn(async () => ({ status: storyDevice().permissionAnswer ?? 'denied' }))
  .mockName('Notifications.requestPermissionsAsync')

export const getExpoPushTokenAsync = fn(async (_options: { projectId: string }) => {
  const token = storyDevice().pushToken ?? storyPushToken

  if (isApiLoading(token)) {
    return never<{ data: string }>()
  }

  if (isApiError(token)) {
    throw new Error(token.message)
  }

  return { type: 'expo', data: token }
}).mockName('Notifications.getExpoPushTokenAsync')

export const addNotificationReceivedListener = (listener: Listener) => {
  received.push(listener)
  return { remove: () => { received = received.filter((l) => l !== listener) } }
}

export const addNotificationResponseReceivedListener = (_listener: unknown) => ({ remove: () => undefined })

/** Delivers a notification to the screen, as the phone would when the API sends one */
export const receiveNotification = (content: Record<string, unknown>) => {
  const notification = { request: { identifier: `story-${Date.now()}`, content }, date: Date.now() }
  received.forEach((listener) => listener(notification))
}

export const resetNotifications = () => {
  [setNotificationHandler, setNotificationChannelAsync, getPermissionsAsync, requestPermissionsAsync, getExpoPushTokenAsync]
    .forEach((spy) => spy.mockClear())
}
