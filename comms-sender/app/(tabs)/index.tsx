import * as Notifications from 'expo-notifications';
import { PushNotificationsScreen } from '@/components/PushNotificationsScreen';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default PushNotificationsScreen;
