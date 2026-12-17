import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { useLocalStorage } from './use-local-storage';

export function useDmToken() {
  const [token] = useLocalStorage(LOCAL_STORAGE_KEYS.DM_TOKEN_KEY, '');

  return token;
}

/**
 * @deprecated The AXD token is being retired; this returns the Data Manager
 * token, which is what the app authenticates with. Call `useDmToken` instead
 * (iblai-platform#3086).
 */
export function useAxdToken() {
  return useDmToken();
}
