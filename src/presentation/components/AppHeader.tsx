import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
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
  title: {
    flex: 1,
    marginHorizontal: 16,
    fontSize: 20,
    fontWeight: '700' as const,
    color: t.textDark,
  },
  buttons: { flexDirection: 'row' as const },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginLeft: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  roundOff: { backgroundColor: t.tintNeutral },
  roundText: { fontSize: 15, fontWeight: '700' as const, color: t.iconPrimary },
  roundTextOff: { color: t.iconNeutral },
  menu: {
    position: 'absolute' as const,
    top: 64,
    right: 16,
    minWidth: 200,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
    zIndex: 10,
    elevation: 6,
  },
  menuItem: {
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: 'center' as const,
  },
  menuText: { fontSize: 16, color: t.textPrimary },
});

interface Props {
  title: string;
  /** When set, a back pill with this label replaces the DASH wordmark. */
  backLabel?: string;
  onBack?: () => void;
  onOpenSwitchDistrict: () => void;
  onOpenThemeChange: () => void;
  onOpenLogout: () => void;
}

export function AppHeader({
  title,
  backLabel,
  onBack,
  onOpenSwitchDistrict,
  onOpenThemeChange,
  onOpenLogout,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { toggleMoon } = useTheme();
  const { state } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const initial = state.user?.fullName.trim().charAt(0).toUpperCase() || '?';

  const choose = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return (
    <View testID="app-header">
      <View style={styles.bar}>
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
          <Text style={styles.wordmark}>DASH</Text>
        )}
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <View style={styles.buttons}>
          <Pressable
            testID="header-search"
            accessibilityRole="button"
            accessibilityLabel="Search producers"
            accessibilityState={{ expanded: searchOpen }}
            onPress={() => setSearchOpen(open => !open)}
            style={styles.round}
          >
            <Text style={styles.roundText}>⌕</Text>
          </Pressable>
          <Pressable
            testID="header-moon"
            accessibilityRole="button"
            accessibilityLabel="Switch theme"
            onPress={toggleMoon}
            style={styles.round}
          >
            <Text style={styles.roundText}>☾</Text>
          </Pressable>
          <Pressable
            testID="header-server"
            accessibilityRole="button"
            accessibilityLabel={`Switch district, now ${state.serverCode}`}
            onPress={onOpenSwitchDistrict}
            style={styles.round}
          >
            <Text style={styles.roundText}>{state.serverCode}</Text>
          </Pressable>
          <Pressable
            testID="header-profile"
            accessibilityRole="button"
            accessibilityLabel="Profile menu"
            accessibilityState={{ expanded: menuOpen }}
            onPress={() => setMenuOpen(open => !open)}
            style={styles.round}
          >
            <Text style={styles.roundText}>{initial}</Text>
          </Pressable>
        </View>
      </View>
      {searchOpen ? <HeaderSearch /> : null}
      {menuOpen ? (
        <View testID="profile-menu" style={styles.menu}>
          <Pressable
            testID="profile-menu-theme"
            accessibilityRole="menuitem"
            accessibilityLabel="Theme Change"
            onPress={choose(onOpenThemeChange)}
            style={styles.menuItem}
          >
            <Text style={styles.menuText}>Theme Change</Text>
          </Pressable>
          <Pressable
            testID="profile-menu-logout"
            accessibilityRole="menuitem"
            accessibilityLabel="Logout"
            onPress={choose(onOpenLogout)}
            style={styles.menuItem}
          >
            <Text style={styles.menuText}>Logout</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
