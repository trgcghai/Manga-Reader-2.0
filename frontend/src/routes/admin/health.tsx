import { createFileRoute } from '@tanstack/react-router'
import { HealthDashboard } from '#/components/health/HealthDashboard'

export const Route = createFileRoute('/admin/health')({
  component: HealthDashboard,
})
