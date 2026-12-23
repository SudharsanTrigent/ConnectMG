import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CallPlanHomeScreen } from '../screens/callPlan/CallPlanHomeScreen';
import { OptimizeRoutesScreen } from '../screens/callPlan/OptimizeRoutesScreen';
import { SearchResultsScreen } from '../screens/callPlan/SearchResultsScreen';
import { SetRegionScreen } from '../screens/callPlan/SetRegionScreen';
import { WorkScreen } from '../screens/callPlan/WorkScreen';
import type { CallPlanStackParamList } from './types';

const Stack = createNativeStackNavigator<CallPlanStackParamList>();

/**
 * The Call Plan tab: home, Set Region, Search Results, Optimize Routes and Work,
 * each with a back pill. A plan sent in a release build returns to home.
 */
export function CallPlanStack() {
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
            onWork={weekStart => navigation.navigate('Work', { weekStart })}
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
            onOptimize={() =>
              navigation.navigate('OptimizeRoutes', route.params)
            }
            onPlanSent={() => navigation.popToTop()}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="OptimizeRoutes">
        {({ navigation, route }) => (
          <OptimizeRoutesScreen
            weekStart={route.params.weekStart}
            mode={route.params.mode}
            onBack={() => navigation.goBack()}
            onDone={() => navigation.popToTop()}
            // The back gesture is off while a create or update call runs.
            onSendingChange={sending =>
              navigation.setOptions({ gestureEnabled: !sending })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Work">
        {({ navigation, route }) => (
          <WorkScreen
            weekStart={route.params.weekStart}
            onBack={() =>
              navigation.canGoBack()
                ? navigation.goBack()
                : navigation.navigate('CallPlanHome')
            }
            onWeekChange={weekStart => navigation.setParams({ weekStart })}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
