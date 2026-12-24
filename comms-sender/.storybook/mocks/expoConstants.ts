import { storyDevice } from './device'

// Stands in for 'expo-constants': app.json as the app sees it, with the EAS project ID the story asks for
const Constants = {
  get expoConfig() {
    const projectId = storyDevice().projectId === undefined ? 'story-project-id' : storyDevice().projectId
    return { name: 'comms-sender', slug: 'comms-sender', version: '1.0.0', extra: { eas: { projectId } } }
  },
  easConfig: null,
}

export default Constants
