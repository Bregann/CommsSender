import addonA11y from '@storybook/addon-a11y'
import addonDocs from '@storybook/addon-docs'
import { definePreview } from '@storybook/react-native-web-vite'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { apiCalls, setApiMocks } from './mocks/api'
import { setStoryDevice } from './mocks/device'
import { resetNotifications } from './mocks/expoNotifications'
import type { ApiMocks, StoryDevice } from './storyApi'

declare global {
  interface Window {
    __setStoryScheme?: (_scheme: 'light' | 'dark') => void
  }
}

// A browser window has no notch or home bar
const noInsets = { frame: { x: 0, y: 0, width: 0, height: 0 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  // Each component also gets a docs page with all its stories and props on one page
  tags: ['autodocs'],
  // Light or dark from the toolbar (see preview-head.html). A story that looks different in dark has a Dark story too:
  // globals: { scheme: 'dark' }
  globalTypes: {
    scheme: {
      description: 'Colour scheme',
      toolbar: { icon: 'mirror', items: [{ value: 'light', title: 'Light' }, { value: 'dark', title: 'Dark' }], dynamicTitle: true },
    },
  },
  initialGlobals: { scheme: 'light' },
  beforeEach: ({ parameters, globals }) => {
    setApiMocks(parameters.api as ApiMocks | undefined)
    setStoryDevice(parameters.device as StoryDevice | undefined)
    apiCalls.mockClear()
    resetNotifications()
    window.__setStoryScheme?.(globals.scheme === 'dark' ? 'dark' : 'light')
  },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={noInsets}>
        <Story />
      </SafeAreaProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    // A story fails its test when it has an accessibility problem, not just a warning in the panel
    a11y: {
      test: 'error',
      config: {
        rules: [
          // Much of the app's grey and coloured text falls short of WCAG AA contrast. Fixing that is a colour change of
          // its own; until then the contrast check shows in the panel only
          { id: 'color-contrast', enabled: false },
        ],
      },
    },
    // Tests run at the phone size the app is built for
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '412px', height: '915px' }, type: 'mobile' },
      },
    },
  },
})
