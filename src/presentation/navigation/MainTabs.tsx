import React, { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp, RouteProp } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { useReturnToView } from '../hooks/useReturnToView';
import { useCallPlan } from '../providers/CallPlanProvider';
import { useTheme } from '../providers/ThemeProvider';
import { HomeScreen } from '../screens/HomeScreen';
import { PlaceholderScreen } from '../screens/PlaceholderScreen';
import { ProspectsScreen } from '../screens/prospects/ProspectsScreen';
import { CallPlanStack } from './CallPlanStack';
import type { RootStackParamList, TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

function TabHeader({ title }: { title: string }) {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  return (
    <AppHeader
      title={title}
      onOpenSwitchDistrict={() => navigation.navigate('SwitchDistrict')}
      onOpenThemeChange={() => navigation.navigate('ThemeChange')}
      onOpenLogout={() => navigation.navigate('LogoutConfirm')}
    />
  );
}

const HomeHeader = () => <TabHeader title="Home" />;
const ProspectsHeader = () => <TabHeader title="Prospects" />;
const CallPlanHeader = () => <TabHeader title="Call Plan" />;
const SummaryHeader = () => <TabHeader title="Summary" />;

const ProspectsTab = () => <ProspectsScreen />;
const CallPlanTab = () => <CallPlanStack />;

// The call plan copy is refreshed when Home gains focus (W7); a recent one is kept.
function HomeTab() {
  const { lookup } = useCallPlan();
  useEffect(() => {
    lookup.refresh({ skipIfRecent: true }).catch(() => undefined);
  }, [lookup]);
  useReturnToView(() => {
    lookup.refresh({ skipIfRecent: true }).catch(() => undefined);
  });
  return <HomeScreen />;
}
const SummaryTab = ({
  route,
}: {
  route: RouteProp<TabParamList, 'Summary'>;
}) => (
  <PlaceholderScreen
    name="Summary"
    detail={
      route.params
        ? `${route.params.name} (${route.params.agentNumber})`
        : undefined
    }
  />
);

export function MainTabs() {
  const { tokens } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: tokens.brandPrimary,
        tabBarInactiveTintColor: tokens.iconSecondary,
        tabBarStyle: {
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.bgBorder,
        },
        tabBarIcon: () => null,
        tabBarLabelStyle: { fontSize: 14, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeTab}
        options={{
          title: 'Home',
          tabBarButtonTestID: 'tab-home',
          tabBarAccessibilityLabel: 'Home',
          header: HomeHeader,
        }}
      />
      <Tab.Screen
        name="Prospects"
        component={ProspectsTab}
        options={{
          title: 'Prospects',
          tabBarButtonTestID: 'tab-prospects',
          tabBarAccessibilityLabel: 'Prospects',
          header: ProspectsHeader,
        }}
      />
      <Tab.Screen
        name="CallPlan"
        component={CallPlanTab}
        options={{
          title: 'Call Plan',
          tabBarButtonTestID: 'tab-call-plan',
          tabBarAccessibilityLabel: 'Call Plan',
          header: CallPlanHeader,
        }}
      />
      <Tab.Screen
        name="Summary"
        component={SummaryTab}
        options={{
          title: 'Summary',
          tabBarButtonTestID: 'tab-summary',
          tabBarAccessibilityLabel: 'Summary',
          header: SummaryHeader,
        }}
      />
    </Tab.Navigator>
  );
}
