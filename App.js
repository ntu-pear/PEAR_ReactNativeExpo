import React, { useState, useEffect, useCallback } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { LogBox, Alert } from 'react-native';
import { View } from 'native-base';

// Custom import from https://docs.nativebase.io/
import { NativeBaseProvider } from 'native-base';
import colors from 'app/config/colors';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';

// Import from Screens or Components
import OfflineNotice from 'app/components/OfflineNotice';

// Navigation or Routing related import
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AuthNavigator from 'app/navigation/AuthNavigator';

import AuthContext from 'app/auth/context';
import { setSessionExpiredHandler } from 'app/api/client';
import authStorage from 'app/auth/authStorage';
import patientDraft from 'app/utility/patientDraft';

// Removal of token/user login persistence (see lines 36-37) -- Justin
// import authStorage from './app/auth/authStorage';
const AppStack = createNativeStackNavigator();

const AppStackScreen = ({ user }) => (
  <AppStack.Navigator screenOptions={{ headerShown: false }}>
    {user ? (
      <AppStack.Screen
        name="App"
        getComponent={() => require('app/navigation/AppNavigator').default}
      />
    ) : (
      <AppStack.Screen name="Auth" component={AuthNavigator} />
    )}
  </AppStack.Navigator>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [acceptRejectNotifID, setAcceptRejectNotifID] = useState(-1);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  // Never stay on the splash if a font download stalls: after 5 s render
  // with the platform font; Inter applies once it arrives.
  const [fontWaitOver, setFontWaitOver] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setFontWaitOver(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  // Global handler for expired sessions (401 from any API call)
  const handleSessionExpired = useCallback(() => {
    Alert.alert(
      'Session Expired',
      'Your session has expired. Please log in again.',
      [
        {
          text: 'OK',
          onPress: async () => {
            await authStorage.removeToken();
            await patientDraft.clearDraft();
            setUser(null);
          },
        },
      ],
    );
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(handleSessionExpired);
  }, [handleSessionExpired]);

  // Reference on fixing theme issue
  // https://stackoverflow.com/questions/48253357/react-navigation-default-background-color
  const MyTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.white,
    },
  };
  LogBox.ignoreLogs([
    'Invalid prop textStyle of type array supplied to Cell',
    'In React 18, SSRProvider is not necessary and is a noop',
  ]);

  // Removal of user login persistence as recommendation by prof for security issue: Enforce login
  // long-term token persistence is not very secure - imagine a banking app (meeting: 14/10/2023) -- Justin

  // useEffect(() => {
  //   restoreUser();
  // }, []);

  // const restoreUser = async () => {
  //   const user = await authStorage.getUser();
  //   if (user) setUser(user);
  // };

  // Wait for Inter so text never flashes in the system font. If loading
  // fails, render anyway with the platform fallback.
  const ready = fontsLoaded || fontError || fontWaitOver;
  // Hide the native splash once the app can render (Expo Go may keep it up).
  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    // NativeBaseProvider is a component that makes the theme available throughout your app.
    <NativeBaseProvider>
      <AuthContext.Provider
        value={{ user, setUser, acceptRejectNotifID, setAcceptRejectNotifID }}
      >
        <OfflineNotice />
        <NavigationContainer theme={MyTheme}>
          {/* {user ? <AppNavigator /> : <AuthNavigator />} using this had render issues
          Reference to render fix: https://stackoverflow.com/questions/72800167/login-screen-rendering-twice-after-logout-on-react-navigation-6 */}

          {/* <DebugNavigator/> */}
          <AppStackScreen user={user} />
        </NavigationContainer>
      </AuthContext.Provider>
    </NativeBaseProvider>
  );
}

// Does not seem to be used. -- Justin
// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
// });
