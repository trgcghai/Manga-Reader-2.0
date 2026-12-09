import { useQuery } from '@tanstack/react-query'
import { getHealth } from '#/services/api/healthApi'
import type { HealthCheckError, HealthResult } from '#/services/api/healthApi'

export function useHealth() {
  return useQuery<HealthResult, HealthCheckError>({
    queryKey: ['health'],
    queryFn: ({ signal }) => getHealth(signal),
    retry: false,
    staleTime: 0,
    refetchInterval: 30000,
    // Attempt checks even when the browser reports offline; show the actual failure.
    networkMode: 'always',
  })
}
