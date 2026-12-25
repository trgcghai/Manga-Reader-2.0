import { isAxiosError } from 'axios'
import type { ApiErrorResponse } from '#/services/api/api'

export function errorMessage(error: unknown) {
  if (isAxiosError<ApiErrorResponse>(error)) {
    const problem = error.response?.data.error
    if (problem) return problem.details.join(', ') || problem.message
  }
  return error && typeof error === 'object' && 'message' in error
    ? String(error.message)
    : 'Request failed'
}
