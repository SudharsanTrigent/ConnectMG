import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CallPlanHomeScreen } from '../screens/callPlan/CallPlanHomeScreen';
import { SearchResultsScreen } from '../screens/callPlan/SearchResultsScreen';
import { SetRegionScreen } from '../screens/callPlan/SetRegionScreen';
import type { CallPlanStackParamList } from './types';

const Stack = createNativeStackNavigator<CallPlanStackParamList>();

interface Props {
  /** Hands a week to the Work view (U5). */
  onWork?: (weekStart: string) => void;
  /** Hands the scheduler to Optimize Routes (U5). */
  onOptimize?: () => void;
}

/**
 * The Call Plan tab: home, Set Region and Search Results with back pills.
 * Work and Optimize Routes belong to U5; their handlers come in as props.
 */
export function CallPlanStack({ onWork, onOptimize }: Props) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CallPlanHome">
        {({ navigation }) => (
          <CallPlanHomeScreen
            onCreate={weekStart =>
              navigation.navigate('SetRegion', { weekStart, mode: 'create' })
            }
            onEdit={weekStart =>
              navigation.navigate('SearchResults', { weekStart, mode: 'edit' })
            }
            onWork={onWork}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="SetRegion">
        {({ navigation, route }) => (
          <SetRegionScreen
            weekStart={route.params.weekStart}
            onBack={() => navigation.goBack()}
            onResults={() => navigation.navigate('SearchResults', route.params)}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="SearchResults">
        {({ navigation, route }) => (
          <SearchResultsScreen
            weekStart={route.params.weekStart}
            mode={route.params.mode}
            onBack={() =>
              navigation.canGoBack()
                ? navigation.goBack()
                : navigation.navigate('SetRegion', route.params)
            }
            onRefine={() => navigation.navigate('SetRegion', route.params)}
            onOptimize={onOptimize}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
