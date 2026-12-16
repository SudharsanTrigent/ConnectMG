import { useContext, useEffect, useRef } from 'react';
import { NavigationContext } from '@react-navigation/native';

/**
 * Runs the callback each time the screen comes back into view (the tab gets
 * focus). Outside a navigator it does nothing.
 */
export function useReturnToView(onReturn: () => void): void {
  const navigation = useContext(NavigationContext);
  const callback = useRef(onReturn);
  callback.current = onReturn;
  useEffect(() => {
    if (!navigation) {
      return undefined;
    }
    return navigation.addListener('focus', () => callback.current());
  }, [navigation]);
}
