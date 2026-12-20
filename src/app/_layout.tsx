// Only the two weights used, so the other 14 are not bundled.
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { C } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.sky } };

export default function RootLayout() {
  const [loaded] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_700Bold });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <NativeTabs
        backgroundColor={C.bg}
        tintColor={C.sky}
        iconColor={{ default: C.muted, selected: C.sky }}
        labelStyle={{ default: { color: C.muted }, selected: { color: C.sky } }}
        indicatorColor="rgba(90,176,255,0.18)">
        <NativeTabs.Trigger name="race">
          <NativeTabs.Trigger.Label>Race</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={require('@/assets/images/tabs/race.png')} renderingMode="template" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Launch</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={require('@/assets/images/tabs/launches.png')} renderingMode="template" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="maps">
          <NativeTabs.Trigger.Label>Maps</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={require('@/assets/images/tabs/maps.png')} renderingMode="template" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="space">
          <NativeTabs.Trigger.Label>In Space</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={require('@/assets/images/tabs/space.png')} renderingMode="template" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="history">
          <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={require('@/assets/images/tabs/history.png')} renderingMode="template" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}
