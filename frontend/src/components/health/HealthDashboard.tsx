import {
  Activity,
  Check,
  Database,
  HardDrive,
  RefreshCw,
  Server,
} from 'lucide-react'
import { useHealth } from '#/hooks/useHealth'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import {
  ErrorDisplay,
  ErrorTitle,
  ErrorDescription,
} from '#/components/ui/error-display'

const dependencies = [
  {
    key: 'postgres',
    name: 'PostgreSQL',
    description: 'Manga library database',
    icon: Database,
  },
  {
    key: 'redis',
    name: 'Redis',
    description: 'Application cache',
    icon: Server,
  },
  {
    key: 'storage',
    name: 'Object storage',
    description: 'Covers and chapter files',
    icon: HardDrive,
  },
] as const

export function HealthDashboard() {
  const {
    data,
    error,
    isError,
    isPending,
    isFetching,
    refetch,
    dataUpdatedAt,
    errorUpdatedAt,
  } = useHealth()
  // Query retains previous data on refetch errors. Never present that as current health.
  const result = isError ? undefined : data
  const checkedAt = isError ? errorUpdatedAt : dataUpdatedAt
  const httpStatus = isError ? error.httpStatus : result?.httpStatus
  const duration = isError ? error.durationMs : result?.durationMs

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Health</h1>
          <p className="text-sm text-muted-foreground">
            API and dependency connectivity for your manga library.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw data-icon="inline-start" />
          {isFetching ? 'Checking…' : 'Refresh'}
        </Button>
      </div>

      <div aria-live="polite" aria-busy={isFetching}>
        {isError ? (
          <ErrorDisplay role="alert">
            <ErrorTitle>Health check unavailable</ErrorTitle>
            <ErrorDescription>{error.message}</ErrorDescription>
          </ErrorDisplay>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity aria-hidden="true" className="size-5" />
                System status
              </CardTitle>
              <CardDescription>
                {isFetching
                  ? 'Checking the API…'
                  : 'Latest completed health check'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isPending ? (
                <Skeleton className="h-6 w-52" />
              ) : (
                <Badge>
                  <Check aria-hidden="true" />
                  All systems operational
                </Badge>
              )}
            </CardContent>
            <CardFooter>
              <p className="text-sm text-muted-foreground">
                Checks refresh every 30 seconds while this page is active.
              </p>
            </CardFooter>
          </Card>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {dependencies.map(({ key, name, description, icon: Icon }) => (
          <Card key={key}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Icon aria-hidden="true" className="size-4" />
                {name}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
              {isPending ? (
                <Skeleton className="h-5 w-20" />
              ) : (
                <Badge
                  variant={
                    result?.health[key] === 'connected'
                      ? 'secondary'
                      : 'outline'
                  }
                >
                  {result?.health[key] === 'connected'
                    ? 'Connected'
                    : 'Unknown'}
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Check details</CardTitle>
          <CardDescription>
            GET /health · Uses the same API connection as the admin dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted-foreground">Last checked</dt>
              <dd className="mt-1 text-sm">
                {checkedAt
                  ? new Date(checkedAt).toLocaleString()
                  : 'Not checked yet'}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Response time</dt>
              <dd className="mt-1 text-sm">
                {duration === undefined ? '—' : `${duration} ms`}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">HTTP status</dt>
              <dd className="mt-1 text-sm">{httpStatus ?? 'No response'}</dd>
            </div>
          </dl>
        </CardContent>
        <CardFooter>
          <p className="text-sm text-muted-foreground">
            The API stops at the first failed dependency. Unknown means no
            current status was reported for that service.
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}
