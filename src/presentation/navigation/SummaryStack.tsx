import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NotesScreen } from '../screens/summary/NotesScreen';
import { SummaryScreen } from '../screens/summary/SummaryScreen';
import type {
  RootStackParamList,
  SummaryStackParamList,
  TabParamList,
} from './types';

const Stack = createNativeStackNavigator<SummaryStackParamList>();

interface Props {
  /** The agent the Summary tab was opened with, if any. */
  params: TabParamList['Summary'];
}

/**
 * The Summary tab: the Summary screen and the full-screen Notes screen with its
 * "Summary" back pill. The Notes screen draws its own header.
 */
export function SummaryStack({ params }: Props) {
  const root = useNavigation<NavigationProp<RootStackParamList>>();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SummaryHome">
        {({ navigation }) => (
          <SummaryScreen
            agentNumber={params?.agentNumber}
            onOpenNotes={agentNumber =>
              navigation.navigate('Notes', { agentNumber })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Notes">
        {({ navigation, route }) => (
          <NotesScreen
            agentNumber={route.params.agentNumber}
            onBack={() =>
              navigation.canGoBack()
                ? navigation.goBack()
                : navigation.navigate('SummaryHome')
            }
            onOpenSwitchDistrict={() => root.navigate('SwitchDistrict')}
            onOpenLogout={() => root.navigate('LogoutConfirm')}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
