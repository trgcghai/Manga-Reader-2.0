import { Activity, Database, HardDrive, RefreshCw, Server } from 'lucide-react'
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
import { cn } from '#/lib/utils'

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
  const result = isError ? undefined : data
  const checkedAt = isError ? errorUpdatedAt : dataUpdatedAt
  const degraded = result?.health.status === 'degraded'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Health</h1>
          <p className="text-sm text-muted-foreground">
            API and dependency connectivity for your manga library.
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Refresh"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw data-icon="inline-start" />
        </Button>
      </div>

      <div aria-live="polite" aria-busy={isFetching}>
        {isError ? (
          <ErrorDisplay role="alert">
            <ErrorTitle>Health check unavailable</ErrorTitle>
            <ErrorDescription>{error.message}</ErrorDescription>
          </ErrorDisplay>
        ) : (
          <Card className="bg-background shadow-none">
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
                <Badge
                  variant={degraded ? 'destructive' : 'default'}
                  className={cn(!degraded && 'bg-green-500 text-green-900')}
                >
                  {degraded ? 'Service degraded' : 'All systems operational'}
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
          <Card key={key} className="bg-background shadow-none">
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
                    result?.health[key] === 'failed'
                      ? 'destructive'
                      : result
                        ? 'default'
                        : 'outline'
                  }
                  className={cn(
                    result?.health[key] === 'connected' &&
                      'bg-green-500 text-green-900',
                  )}
                >
                  {result?.health[key] === 'connected'
                    ? 'Connected'
                    : result?.health[key] === 'failed'
                      ? 'Failed'
                      : 'Unknown'}
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-background shadow-none">
        <CardHeader>
          <CardTitle>Check details</CardTitle>
          <CardDescription>
            Dependencies are checked independently with a three-second timeout.
            Failed means the check failed or timed out. Unknown means the API
            could not return a health report.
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
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}
