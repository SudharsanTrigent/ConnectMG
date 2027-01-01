import React, { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  getFocusedRouteNameFromRoute,
  useNavigation,
} from '@react-navigation/native';
import { Binoculars, House, Info, List } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { NavigationProp, RouteProp } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { useReturnToView } from '../hooks/useReturnToView';
import { useCallPlan } from '../providers/CallPlanProvider';
import { useSession } from '../providers/SessionProvider';
import { useTheme } from '../providers/ThemeProvider';
import { HomeScreen } from '../screens/HomeScreen';
import { ProspectsScreen } from '../screens/prospects/ProspectsScreen';
import { CallPlanStack } from './CallPlanStack';
import { SummaryStack } from './SummaryStack';
import { emitCallPlanTabPressed } from './callPlanTabPress';
import type { RootStackParamList, TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

function TabHeader({ title }: { title: string }) {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  return (
    <AppHeader
      title={title}
      onOpenSwitchDistrict={() => navigation.navigate('SwitchDistrict')}
      onOpenLogout={() => navigation.navigate('LogoutConfirm')}
    />
  );
}

/** Draws a tab's icon in the colour the tab bar passes for its state. */
const tabIcon =
  (Icon: LucideIcon) =>
  ({ color, size }: { color: string; size: number }) =>
    <Icon color={color} size={size} />;
const HomeIcon = tabIcon(House);
const ProspectsIcon = tabIcon(Binoculars);
const CallPlanIcon = tabIcon(List);
const SummaryIcon = tabIcon(Info);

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
// The Summary tab: the Summary screen and the Notes screen (U6). A server switch
// clears the agent the tab was opened with, so it opens on the default agent (S1 step 2, Step 16).
function SummaryTab({
  navigation,
  route,
}: {
  navigation: NavigationProp<TabParamList, 'Summary'>;
  route: RouteProp<TabParamList, 'Summary'>;
}) {
  const { session } = useSession();
  useEffect(
    () =>
      session.onServerChanged(() =>
        navigation.setParams({ agentNumber: undefined, name: undefined }),
      ),
    [navigation, session],
  );
  return <SummaryStack params={route.params} />;
}
/** The Summary tab shows no tab header or tab bar on the full-screen Notes screen. */
const summaryOptions = ({
  route,
}: {
  route: RouteProp<TabParamList, 'Summary'>;
}) => {
  const onNotes = getFocusedRouteNameFromRoute(route) === 'Notes';
  return {
    title: 'Summary',
    tabBarIcon: SummaryIcon,
    tabBarButtonTestID: 'tab-summary',
    tabBarAccessibilityLabel: 'Summary',
    header: SummaryHeader,
    ...(onNotes
      ? { headerShown: false, tabBarStyle: { display: 'none' as const } }
      : {}),
  };
};

export function MainTabs() {
  const { tokens } = useTheme();
  const { lookup } = useCallPlan();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: tokens.brandPrimary,
        tabBarInactiveTintColor: tokens.iconSecondary,
        tabBarStyle: {
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.bgBorder,
        },
        // Tablets default to the label beside the icon; the design has it below.
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontSize: 13, fontWeight: '500' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeTab}
        options={{
          title: 'Home',
          tabBarIcon: HomeIcon,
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
          tabBarIcon: ProspectsIcon,
          tabBarButtonTestID: 'tab-prospects',
          tabBarAccessibilityLabel: 'Prospects',
          header: ProspectsHeader,
        }}
      />
      <Tab.Screen
        name="CallPlan"
        component={CallPlanTab}
        listeners={{
          // Every press reads getCallPlan again, so the screens never show a stale plan.
          tabPress: () => {
            lookup.refresh({ force: true }).catch(() => undefined);
            emitCallPlanTabPressed();
          },
        }}
        options={{
          title: 'Call Plan',
          tabBarIcon: CallPlanIcon,
          tabBarButtonTestID: 'tab-call-plan',
          tabBarAccessibilityLabel: 'Call Plan',
          header: CallPlanHeader,
        }}
      />
      <Tab.Screen
        name="Summary"
        component={SummaryTab}
        options={summaryOptions}
      />
    </Tab.Navigator>
  );
}
