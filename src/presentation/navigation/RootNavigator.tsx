import React from 'react';
import { StatusBar } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useStartCheck } from '../hooks/useStartCheck';
import { useSession } from '../providers/SessionProvider';
import { useTheme } from '../providers/ThemeProvider';
import { ConfigProblemScreen } from '../screens/ConfigProblemScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { LogoutConfirm } from '../screens/LogoutConfirm';
import { Splash } from '../screens/Splash';
import { SwitchDistrictScreen } from '../screens/SwitchDistrictScreen';
import { ThemeChangeScreen } from '../screens/ThemeChangeScreen';
import { MainTabs } from './MainTabs';
import type { AuthStackParamList, RootStackParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { session, state } = useSession();
  const { tokens, scheme } = useTheme();
  const ready = useStartCheck(session);

  const navigationTheme = {
    ...DefaultTheme,
    dark: scheme === 'dark',
    colors: {
      ...DefaultTheme.colors,
      primary: tokens.brandPrimary,
      background: tokens.bgPage,
      card: tokens.bgSurface,
      text: tokens.textPrimary,
      border: tokens.bgBorder,
      notification: tokens.statusDanger,
    },
  };

  const statusBar = (
    <StatusBar
      barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
    />
  );

  if (!ready) {
    return (
      <>
        {statusBar}
        <Splash />
      </>
    );
  }
  if (state.phase === 'configStop') {
    return (
      <>
        {statusBar}
        <ConfigProblemScreen missing={state.missingSettings} />
      </>
    );
  }

  const signedIn =
    state.phase === 'signedIn' || state.phase === 'switchingServer';

  return (
    <>
      {statusBar}
      <NavigationContainer theme={navigationTheme}>
        {signedIn ? (
          <RootStack.Navigator screenOptions={{ headerShown: false }}>
            <RootStack.Screen name="MainTabs" component={MainTabs} />
            <RootStack.Screen
              name="SwitchDistrict"
              options={{ presentation: 'modal' }}
            >
              {({ navigation }) => (
                <SwitchDistrictScreen onClose={() => navigation.goBack()} />
              )}
            </RootStack.Screen>
            <RootStack.Screen
              name="ThemeChange"
              options={{ presentation: 'modal' }}
            >
              {({ navigation }) => (
                <ThemeChangeScreen onClose={() => navigation.goBack()} />
              )}
            </RootStack.Screen>
            <RootStack.Screen
              name="LogoutConfirm"
              options={{ presentation: 'transparentModal' }}
            >
              {({ navigation }) => (
                <LogoutConfirm onClose={() => navigation.goBack()} />
              )}
            </RootStack.Screen>
          </RootStack.Navigator>
        ) : (
          <AuthStack.Navigator screenOptions={{ headerShown: false }}>
            <AuthStack.Screen name="Login" component={LoginScreen} />
          </AuthStack.Navigator>
        )}
      </NavigationContainer>
    </>
  );
}
