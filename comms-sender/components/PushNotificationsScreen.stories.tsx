import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { act } from 'react'
import { expect, waitFor } from 'storybook/test'
import { apiCalls } from '../.storybook/mocks/api'
import { getExpoPushTokenAsync, receiveNotification, requestPermissionsAsync } from '../.storybook/mocks/expoNotifications'
import { apiError, apiLoading, storyPushToken } from '../.storybook/storyApi'
import { PushNotificationsScreen } from './PushNotificationsScreen'

const register = 'POST /PushToken/RegisterPushToken'

const meta = {
  component: PushNotificationsScreen,
  parameters: { api: { [register]: null } },
} satisfies Meta<typeof PushNotificationsScreen>

export default meta
type Story = StoryObj<typeof meta>

/** Notifications allowed and a push token from Expo, ready to send to the API */
export const Ready: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(storyPushToken)).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Register Token with API' })).toBeEnabled()
    await expect(canvas.getByText('Status: Not registered')).toBeVisible()
    await expect(getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'story-project-id' })
  },
}

export const Registers: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Register Token with API' }))

    await expect(await canvas.findByText('Status: ✓ Registered successfully')).toBeVisible()
    await expect(apiCalls).toHaveBeenCalledExactlyOnceWith('POST', '/PushToken/RegisterPushToken', storyPushToken)
  },
}

/** The API turns the token down; the status shows its answer */
export const RegistrationFails: Story = {
  parameters: { api: { [register]: apiError(401, 'Invalid API key') } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Register Token with API' }))

    await expect(await canvas.findByText('Status: ✗ Failed: HTTP 401: Invalid API key')).toBeVisible()
  },
}

/** While the API is answering, the button can't send the token a second time */
export const Registering: Story = {
  parameters: { api: { [register]: apiLoading } },
  play: async ({ canvas, userEvent }) => {
    const button = await canvas.findByRole('button', { name: 'Register Token with API' })
    await userEvent.click(button)

    await expect(await canvas.findByText('Status: Registering...')).toBeVisible()
    await waitFor(() => expect(button).toBeDisabled())
    await expect(apiCalls).toHaveBeenCalledOnce()
  },
}

/** Still waiting for Expo to hand out a push token */
export const WaitingForToken: Story = {
  parameters: { device: { pushToken: apiLoading } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Loading...')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Register Token with API' })).toBeDisabled()
  },
}

/** First run: the app asks for permission and the person allows it */
export const AsksForPermission: Story = {
  parameters: { device: { permission: 'undetermined', permissionAnswer: 'granted' } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(storyPushToken)).toBeVisible()
    await expect(requestPermissionsAsync).toHaveBeenCalledOnce()
  },
}

/** Notifications turned off for the app: there's no token to register */
export const PermissionDenied: Story = {
  parameters: { device: { permission: 'denied', permissionAnswer: 'denied' } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Not available')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Register Token with API' })).toBeDisabled()
    await expect(getExpoPushTokenAsync).not.toHaveBeenCalled()
  },
}

/** Push notifications need a real phone */
export const Simulator: Story = {
  parameters: { device: { isDevice: false } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Not available')).toBeVisible()
    await expect(getExpoPushTokenAsync).not.toHaveBeenCalled()
  },
}

/** Expo's push service couldn't be reached */
export const TokenFails: Story = {
  parameters: { device: { pushToken: apiError(503, 'Expo push service unavailable') } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Not available')).toBeVisible()
  },
}

/** The API sends a notification while the app is open */
export const NotificationReceived: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText(storyPushToken)
    await expect(canvas.getByText('None')).toBeVisible()

    act(() => receiveNotification({ title: 'Bin day', body: 'Put the green bin out', data: { source: 'CommsSender' } }))

    await expect(await canvas.findByText('See below')).toBeVisible()
    await expect(canvas.getByText('1')).toBeVisible()
    await expect(canvas.getByText(/"body": "Put the green bin out"/)).toBeVisible()
  },
}

export const Dark: Story = {
  globals: { scheme: 'dark' },
  play: async ({ canvas }) => {
    await canvas.findByText(storyPushToken)
    await expect(canvas.getByText('Push Notifications')).toHaveStyle({ color: 'rgb(255, 255, 255)' })
  },
}
