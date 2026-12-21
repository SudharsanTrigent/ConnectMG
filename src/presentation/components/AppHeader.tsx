import React, { useContext, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { LogOut, Moon, Search, Server } from 'lucide-react-native';
import { APP_VERSION } from '../../config/settings';
import type { ThemeTokens } from '../../domain/theme';
import { useSession } from '../providers/SessionProvider';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { HeaderSearch } from './HeaderSearch';

const makeStyles = (t: ThemeTokens) => ({
  bar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: t.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  wordmark: { fontSize: 18, fontWeight: '800' as const, color: t.brandAccent },
  backPill: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  backText: { fontSize: 14, fontWeight: '600' as const, color: t.textLink },
  // Fills the bar below the status bar so the title sits centred on the
  // screen, whatever the widths of the wordmark and the buttons.
  titleLayer: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  title: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: t.textDark,
  },
  spacer: { flex: 1 },
  buttons: { flexDirection: 'row' as const },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginLeft: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintNeutral,
  },
  serverRound: {
    backgroundColor: t.bgSurface,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
  },
  profileRound: { backgroundColor: t.tintBlue },
  serverCode: {
    fontSize: 10,
    fontWeight: '600' as const,
    color: t.iconPrimary,
  },
  roundText: { fontSize: 16, fontWeight: '600' as const, color: t.iconPrimary },
  menu: {
    position: 'absolute' as const,
    right: 16,
    width: 290,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
    overflow: 'hidden' as const,
    zIndex: 10,
    elevation: 6,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  user: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: t.brandPrimary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  avatarText: { fontSize: 18, color: t.textLink },
  userText: { flex: 1, marginLeft: 14 },
  userName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textDark,
  },
  userEmail: { fontSize: 13, color: t.textLight, marginTop: 2 },
  divider: { height: 1, backgroundColor: t.bgBorder },
  menuItem: {
    minHeight: 52,
    paddingHorizontal: 18,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  menuText: { marginLeft: 12, fontSize: 16, color: t.textPrimary },
  version: {
    paddingVertical: 10,
    alignItems: 'center' as const,
    backgroundColor: t.tintNeutral,
  },
  versionText: { fontSize: 13, color: t.textSecondary },
});

interface Props {
  title: string;
  /** When set, a back pill with this label replaces the ConnectMGA wordmark. */
  backLabel?: string;
  onBack?: () => void;
  onOpenSwitchDistrict: () => void;
  onOpenLogout: () => void;
}

export function AppHeader({
  title,
  backLabel,
  onBack,
  onOpenSwitchDistrict,
  onOpenLogout,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens, toggleMoon } = useTheme();
  const { state } = useSession();
  // The header is drawn edge to edge, so it starts below the status bar.
  // Without a SafeAreaProvider (unit tests) the inset is 0.
  const topInset = useContext(SafeAreaInsetsContext)?.top ?? 0;
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const fullName = state.user?.fullName.trim() ?? '';
  const email = state.user?.email.trim() ?? '';
  const initial = fullName.charAt(0).toUpperCase() || '?';

  const choose = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return (
    <View testID="app-header">
      <View style={[styles.bar, { paddingTop: topInset + 12 }]}>
        {backLabel ? (
          <Pressable
            testID="header-back"
            accessibilityRole="button"
            accessibilityLabel={`Back to ${backLabel}`}
            onPress={onBack}
            style={styles.backPill}
          >
            <Text style={styles.backText}>{`‹ ${backLabel}`}</Text>
          </Pressable>
        ) : (
          <Text style={styles.wordmark}>ConnectMGA</Text>
        )}
        <View
          pointerEvents="none"
          style={[styles.titleLayer, { top: topInset }]}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        </View>
        <View style={styles.spacer} />
        <View style={styles.buttons}>
          <Pressable
            testID="header-search"
            accessibilityRole="button"
            accessibilityLabel="Search producers"
            accessibilityState={{ expanded: searchOpen }}
            onPress={() => setSearchOpen(open => !open)}
            style={styles.round}
          >
            <Search size={20} color={tokens.iconDark} />
          </Pressable>
          <Pressable
            testID="header-moon"
            accessibilityRole="button"
            accessibilityLabel="Switch theme"
            onPress={toggleMoon}
            style={styles.round}
          >
            <Moon size={20} color={tokens.iconDark} />
          </Pressable>
          <Pressable
            testID="header-server"
            accessibilityRole="button"
            accessibilityLabel={`Switch district, now ${state.serverCode}`}
            onPress={onOpenSwitchDistrict}
            style={[styles.round, styles.serverRound]}
          >
            <Server size={14} color={tokens.iconPrimary} />
            <Text style={styles.serverCode}>{state.serverCode}</Text>
          </Pressable>
          <Pressable
            testID="header-profile"
            accessibilityRole="button"
            accessibilityLabel="Profile menu"
            accessibilityState={{ expanded: menuOpen }}
            onPress={() => setMenuOpen(open => !open)}
            style={[styles.round, styles.profileRound]}
          >
            <Text style={styles.roundText}>{initial}</Text>
          </Pressable>
        </View>
      </View>
      {searchOpen ? <HeaderSearch /> : null}
      {menuOpen ? (
        <View
          testID="profile-menu"
          style={[styles.menu, { top: topInset + 72 }]}
        >
          <View testID="profile-menu-user" style={styles.user}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.userText}>
              <Text testID="profile-menu-name" style={styles.userName}>
                {fullName.toUpperCase()}
              </Text>
              {email ? (
                <Text testID="profile-menu-email" style={styles.userEmail}>
                  {email}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.divider} />
          <Pressable
            testID="profile-menu-logout"
            accessibilityRole="menuitem"
            accessibilityLabel="Logout"
            onPress={choose(onOpenLogout)}
            style={styles.menuItem}
          >
            <LogOut size={20} color={tokens.iconDark} />
            <Text style={styles.menuText}>Logout</Text>
          </Pressable>
          <View style={styles.version}>
            <Text testID="profile-menu-version" style={styles.versionText}>
              {`Version ${APP_VERSION}`}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
