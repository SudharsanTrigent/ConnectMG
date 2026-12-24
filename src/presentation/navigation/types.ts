export type RootStackParamList = {
  MainTabs: undefined;
  SwitchDistrict: undefined;
  ThemeChange: undefined;
  LogoutConfirm: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
};

export type TabParamList = {
  Home: undefined;
  Prospects: undefined;
  CallPlan: undefined;
  Summary: { agentNumber: string; name: string } | undefined;
};

export type CallPlanStackParamList = {
  CallPlanHome: undefined;
  SetRegion: { weekStart: string; mode: 'create' | 'edit' };
  SearchResults: { weekStart: string; mode: 'create' | 'edit' };
  OptimizeRoutes: { weekStart: string; mode: 'create' | 'edit' };
  Work: { weekStart: string };
};
