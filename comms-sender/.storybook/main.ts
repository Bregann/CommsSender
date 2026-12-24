import { defineMain } from '@storybook/react-native-web-vite/node'
import path from 'node:path'
import type { Plugin } from 'vite'

const root = path.resolve(import.meta.dirname, '..')
const mock = (file: string) => path.join(import.meta.dirname, 'mocks', file)

// Modules that reach outside the browser (the API, the phone's notifications and device info), swapped for stand-ins
// that read the story's parameters. App files are matched by the file they resolve to, so `@/config/api` and
// `../config/api` are both caught; packages are matched by name
const mockedFiles: Record<string, string> = {
  [path.join(root, 'config/api.ts')]: mock('api.ts'),
}

const mockedPackages: Record<string, string> = {
  'expo-notifications': mock('expoNotifications.ts'),
  'expo-device': mock('expoDevice.ts'),
  'expo-constants': mock('expoConstants.ts'),
}

const storyMocks = (): Plugin => ({
  name: 'comms-sender-story-mocks',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (importer === undefined || importer.startsWith(path.join(import.meta.dirname, 'mocks'))) {
      return null
    }

    if (mockedPackages[source] !== undefined) {
      return mockedPackages[source]
    }

    // `@/` imports have usually been turned into absolute paths by the alias already
    if (!source.startsWith('.') && !source.startsWith('@/') && !path.isAbsolute(source)) {
      return null
    }

    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
    return resolved !== null ? mockedFiles[resolved.id.split('?')[0]] ?? null : null
  },
})

type Alias = { find: string | RegExp, replacement: string }

const toAliasList = (alias: unknown): Alias[] => Array.isArray(alias)
  ? alias as Alias[]
  : Object.entries((alias ?? {}) as Record<string, string>).map(([find, replacement]) => ({ find, replacement }))

// Stories sit next to their component: components/<Component>.stories.tsx. (Not in app/: expo-router would take
// every file there for a route.)
export default defineMain({
  stories: ['../components/**/*.stories.tsx'],
  addons: ['@storybook/addon-vitest', '@storybook/addon-a11y', '@storybook/addon-docs'],
  framework: {
    name: '@storybook/react-native-web-vite',
    // Expo's bundler runs the worklets Babel plugin; without it Reanimated's animated styles never update on the web
    options: { pluginReactOptions: { babel: { plugins: ['react-native-worklets/plugin'] } } },
  },
  core: { disableTelemetry: true },
  viteFinal: (config) => ({
    ...config,
    plugins: [storyMocks(), ...(config.plugins ?? [])],
    resolve: {
      ...config.resolve,
      // The app's `@/` imports (tsconfig paths)
      alias: [{ find: /^@\//, replacement: `${root}/` }, ...toAliasList(config.resolve?.alias)],
    },
  }),
})
