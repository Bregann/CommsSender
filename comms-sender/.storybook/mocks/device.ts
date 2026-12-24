import type { StoryDevice } from '../storyApi'

// The story's `parameters.device` (see storyApi.ts), read by the expo-device, expo-constants and expo-notifications
// stand-ins
let device: StoryDevice = {}
const listeners: ((_device: StoryDevice) => void)[] = []

export const setStoryDevice = (next: StoryDevice | undefined) => {
  device = next ?? {}
  listeners.forEach((listener) => listener(device))
}

export const storyDevice = () => device

export const onStoryDevice = (listener: (_device: StoryDevice) => void) => {
  listeners.push(listener)
  listener(device)
}
