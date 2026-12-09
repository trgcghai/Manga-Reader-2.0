import { isAxiosError } from 'axios'
import { z } from 'zod'
import axiosInstance from '#/services/api/api'

const healthSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  postgres: z.enum(['connected', 'failed']),
  redis: z.enum(['connected', 'failed']),
  storage: z.enum(['connected', 'failed']),
})
export type HealthResponse = z.infer<typeof healthSchema>

export interface HealthResult {
  health: HealthResponse
  httpStatus: number
  durationMs: number
}

export class HealthCheckError extends Error {
  constructor(
    message: string,
    public httpStatus: number | undefined,
    public durationMs: number,
  ) {
    super(message)
    this.name = 'HealthCheckError'
  }
}

export async function getHealth(signal?: AbortSignal): Promise<HealthResult> {
  const start = performance.now()
  let httpStatus: number | undefined
  try {
    const response = await axiosInstance.get<unknown>('/health', {
      signal,
      timeout: 10000,
    })
    httpStatus = response.status
    const parsed = healthSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error('The API returned an incomplete health response.')
    }
    return {
      health: parsed.data,
      httpStatus,
      durationMs: Math.round(performance.now() - start),
    }
  } catch (error) {
    let message = 'Could not check API health.'
    if (isAxiosError<{ error?: { message?: string } }>(error)) {
      httpStatus = error.response?.status
      message =
        error.code === 'ECONNABORTED'
          ? 'The health check timed out after 10 seconds.'
          : (error.response?.data.error?.message ?? error.message)
    } else if (
      error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof error.message === 'string'
    ) {
      message = error.message
    }
    throw new HealthCheckError(
      message,
      httpStatus,
      Math.round(performance.now() - start),
    )
  }
}
