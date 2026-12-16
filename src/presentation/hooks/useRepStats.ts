import type { RepStats } from '../../domain/metrics';
import { useSession } from '../providers/SessionProvider';
import { useServices } from '../providers/ServicesProvider';
import { useBlock } from './useBlock';
import type { Block } from './useBlock';

/** Hero and Performance Metrics block: one reports call, three periods (W2). */
export function useRepStats(): Block<RepStats> {
  const { session } = useSession();
  const { metrics } = useServices();
  return useBlock<RepStats>(session, () => metrics.repStats());
}
