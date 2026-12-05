// Base
import React from 'react';
import { Platform } from 'react-native';
import { View } from 'native-base';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, fonts, layout } from 'app/config/theme';
// Navigations
import routes from 'app/navigation/routes';
import DashboardNavigator from 'app/navigation/DashboardNavigator';
import PatientsNavigator from 'app/navigation/PatientsNavigator';
import ConfigNavigator from 'app/navigation/ConfigNavigator';
import AccountNavigator from 'app/navigation/AccountNavigator';
import NotificationNavigator from 'app/navigation/NotificationNavigator';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import useInactivityLogout from 'app/hooks/useInactivityLogout';

// Refer to this doc: https://reactnavigation.org/docs/tab-based-navigation
const Tab = createBottomTabNavigator();

/*
 * Purpose: Hides bottom tab on specific route
 * Reference:
 * (1) https://reactnavigation.org/docs/screen-options-resolution/#setting-parent-screen-options-based-on-child-navigators-state
 * (2) https://medium.com/@mspviraj/hide-bottom-tab-bar-on-a-specific-screen-in-react-navigation-6-0-26d31625d339
 */
function hideBottomTabOnSpecificRoute(route) {
  const routeName = getFocusedRouteNameFromRoute(route) ?? '';
  if (
    routeName === routes.NOTIFICATION_APPROVAL_REQUEST ||
    routeName === routes.ACCOUNT_EDIT
  ) {
    return { display: 'none' };
  }
  // Continue to include other routes here if hiding bottom tab is required
  return;
}

// Tablet emulator 3-button / gesture nav sits under the default tab bar, so
// Notifications (and nearby tabs) were dispatching Android Home/Back.
// Redesign: 78 high, white, top border (CLAUDE.md "Bottom bar"); the Android
// lift above is kept on top of that height.
const androidLift = Platform.OS === 'android' ? 40 : 0;
const liftedTabBarStyle = {
  height: layout.bottomBarHeight + androidLift,
  paddingBottom: androidLift,
  paddingTop: 0,
  backgroundColor: palette.surface,
  borderTopWidth: 1,
  borderTopColor: palette.border,
};

const tabIcon =
  (name) =>
  ({ color }) =>
    <MaterialIcons name={name} color={color} size={24} />;

// Refer to this for configuration: https://reactnavigation.org/docs/bottom-tab-navigator
function AppNavigator() {
  const { panResponder } = useInactivityLogout();
  return (
    <View
      {...panResponder.panHandlers}
      style={{ height: '100%', width: '100%' }}
    >
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: palette.navActive,
          tabBarInactiveTintColor: palette.muted,
          tabBarLabelPosition: 'beside-icon',
          tabBarLabelStyle: {
            fontFamily: fonts.regular,
            fontSize: 15,
            marginLeft: 12,
          },
          tabBarStyle: liftedTabBarStyle,
        }}
      >
        <Tab.Screen
          name={routes.DASHBOARD}
          component={DashboardNavigator}
          options={{
            tabBarTestID: 'Dashboard_Tab',
            tabBarIcon: tabIcon('dashboard'),
          }}
        />
        <Tab.Screen
          name={routes.NOTIFICATION}
          component={NotificationNavigator}
          options={({ route }) => ({
            tabBarTestID: 'Notification_Tab',
            tabBarStyle: {
              ...liftedTabBarStyle,
              ...(hideBottomTabOnSpecificRoute(route) || {}),
            },
            headerShown: false,
            tabBarIcon: tabIcon('notifications-none'),
          })}
        />
        <Tab.Screen
          name={routes.PATIENTS}
          component={PatientsNavigator}
          options={{
            tabBarTestID: 'Patients_Tab',
            tabBarIcon: tabIcon('people-outline'),
          }}
          screenOptions={{ unmountOnBlur: true }}
        />
        <Tab.Screen
          name={routes.CONFIG}
          component={ConfigNavigator}
          options={{
            tabBarTestID: 'Config_Tab',
            tabBarIcon: tabIcon('settings'),
          }}
        />
        <Tab.Screen
          name={routes.ACCOUNT}
          component={AccountNavigator}
          options={({ route }) => ({
            unmountOnBlur: true,
            tabBarStyle: {
              ...liftedTabBarStyle,
              ...(hideBottomTabOnSpecificRoute(route) || {}),
            },
            tabBarTestID: 'Account_Tab',
            tabBarIcon: tabIcon('account-circle'),
          })}
        />
      </Tab.Navigator>
    </View>
  );
}

export default AppNavigator;
