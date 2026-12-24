import { useState, useEffect, useRef } from 'react';
import { StyleSheet, ScrollView, Platform, View, Text, Button, Alert, useColorScheme } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { registerPushToken } from '@/config/api';

export function PushNotificationsScreen() {
  const isDark = useColorScheme() === 'dark';
  const theme = isDark ? dark : light;
  const [pushToken, setPushToken] = useState<string>('Loading...');
  const [notificationCount, setNotificationCount] = useState(0);
  const [registrationStatus, setRegistrationStatus] = useState<string>('Not registered');
  const [lastNotification, setLastNotification] = useState<string>('None');
  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        Alert.alert('Failed to get push token', 'Permission not granted for notifications');
        return;
      }
      
      try {
        const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
        if (!projectId) {
          Alert.alert('Error', 'Project ID not found');
          return;
        }
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      } catch (error) {
        Alert.alert('Error', `Failed to get push token: ${error}`);
      }
    } else {
      Alert.alert('Must use physical device', 'Push notifications don\'t work on simulator/emulator');
    }

    return token;
  }

  async function handleRegisterToken() {
    if (!pushToken || pushToken === 'Loading...' || pushToken === 'Not available') {
      Alert.alert('Error', 'No push token available to register');
      return;
    }

    setRegistrationStatus('Registering...');
    const result = await registerPushToken(pushToken);
    
    if (result.success) {
      setRegistrationStatus('✓ Registered successfully');
      Alert.alert('Success', 'Push token registered with API');
    } else {
      setRegistrationStatus(`✗ Failed: ${result.error}`);
      Alert.alert('Registration Failed', result.error || 'Unknown error');
    }
  }

  useEffect(() => {
    registerForPushNotificationsAsync().then(token => {
      if (token) {
        setPushToken(token);
      } else {
        setPushToken('Not available');
      }
    });

    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setLastNotification(JSON.stringify(notification.request.content, null, 2));
      setNotificationCount(prev => prev + 1);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification tapped:', response);
    });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  return (
    <View style={[styles.container, theme.container]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <Text style={[styles.title, theme.title]}>Push Notifications</Text>
          <Text style={[styles.subtitle, theme.subtitle]}>Ready to receive notifications</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, theme.sectionTitle]}>Push Token</Text>
          <View style={[styles.infoBox, theme.infoBox]}>
            <Text style={[styles.tokenText, theme.tokenText]} selectable>
              {pushToken}
            </Text>
          </View>
          <Text style={[styles.helpText, theme.helpText]}>
            This token will be used by your C# API to send notifications
          </Text>
          <View style={styles.buttonContainer}>
            <Button 
              title="Register Token with API" 
              onPress={handleRegisterToken}
              disabled={pushToken === 'Loading...' || pushToken === 'Not available' || registrationStatus === 'Registering...'}
            />
          </View>
          <Text style={[styles.statusInfo, theme.statusInfo]}>
            Status: {registrationStatus}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, theme.sectionTitle]}>Debug Information</Text>
          <View style={[styles.infoBox, theme.infoBox]}>
            <Text style={[styles.debugItem, theme.debugItem]}>
              Platform: <Text style={styles.bold}>{Platform.OS}</Text>
            </Text>
            <Text style={[styles.debugItem, theme.debugItem]}>
              App Version: <Text style={styles.bold}>{Constants.expoConfig?.version || '1.0.0'}</Text>
            </Text>
            <Text style={[styles.debugItem, theme.debugItem]}>
              Device: <Text style={styles.bold}>
                {Platform.OS === 'ios' ? 'iOS Device' : Platform.OS === 'android' ? 'Android Device' : 'Web'}
              </Text>
            </Text>
            <Text style={[styles.debugItem, theme.debugItem]}>
              Notifications Received: <Text style={styles.bold}>{notificationCount}</Text>
            </Text>
            <Text style={[styles.debugItem, theme.debugItem]}>
              Last Notification: <Text style={styles.bold}>
                {lastNotification === 'None' ? 'None' : 'See below'}
              </Text>
            </Text>
          </View>
          {lastNotification !== 'None' && (
            <View style={[styles.infoBox, theme.infoBox]}>
              <Text style={[styles.tokenText, theme.tokenText]} selectable>
                {lastNotification}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, theme.sectionTitle]}>Status</Text>
          <View style={[styles.statusBox, theme.statusBox]}>
            <Text style={[styles.statusText, theme.statusText]}>✓ App Running</Text>
            <Text style={[styles.statusText, theme.statusText]}>✓ Ready for Push Notifications</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  header: {
    marginBottom: 30,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  infoBox: {
    borderRadius: 8,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  tokenText: {
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  helpText: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
  debugItem: {
    fontSize: 14,
    marginBottom: 8,
  },
  bold: {
    fontWeight: 'bold',
  },
  statusBox: {
    borderRadius: 8,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 14,
    marginBottom: 4,
  },
  buttonContainer: {
    marginTop: 12,
  },
  statusInfo: {
    fontSize: 12,
    marginTop: 8,
  },
});

// The screen follows the phone's light or dark setting (app.json: userInterfaceStyle automatic)
const light = StyleSheet.create({
  container: { backgroundColor: '#fff' },
  title: { color: '#000' },
  subtitle: { color: '#666' },
  sectionTitle: { color: '#000' },
  infoBox: { backgroundColor: '#f5f5f5', borderColor: '#e0e0e0' },
  tokenText: { color: '#000' },
  helpText: { color: '#999' },
  debugItem: { color: '#000' },
  statusBox: { backgroundColor: '#e8f5e9', borderColor: '#c8e6c9' },
  statusText: { color: '#2e7d32' },
  statusInfo: { color: '#666' },
});

const dark = StyleSheet.create({
  container: { backgroundColor: '#000' },
  title: { color: '#fff' },
  subtitle: { color: '#aaa' },
  sectionTitle: { color: '#fff' },
  infoBox: { backgroundColor: '#1c1c1e', borderColor: '#333' },
  tokenText: { color: '#fff' },
  helpText: { color: '#8e8e93' },
  debugItem: { color: '#fff' },
  statusBox: { backgroundColor: '#10261a', borderColor: '#1e4d2b' },
  statusText: { color: '#81c784' },
  statusInfo: { color: '#aaa' },
});
