import { onStoryDevice } from './device'

// Stands in for 'expo-device': a phone, unless the story says it's a simulator (`parameters.device.isDevice: false`)
// eslint-disable-next-line import/no-mutable-exports -- a live binding, so `Device.isDevice` follows the story
export let isDevice = true

onStoryDevice((device) => {
  isDevice = device.isDevice ?? true
})
