import type { MangaDetailResponse, ReadingFlag } from '#/services/api/mangaApi'
import { READING_FLAGS } from '#/services/api/mangaApi'
import { Badge } from '#/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { BookOpen, Bookmark, Info, Tags, UserRoundPen } from 'lucide-react'
import { getStatusVariant, getReadingFlagLabel } from '#/lib/mangaUtils'
import { useUpdateMangaFlag } from '#/hooks/useManga'

interface MangaDetailHeaderProps {
  manga: MangaDetailResponse
}

export function MangaDetailHeader({ manga }: MangaDetailHeaderProps) {
  const updateFlag = useUpdateMangaFlag()
  const authors = manga.authors ?? []
  const genres = manga.genres ?? []

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <div className="shrink-0 md:w-72">
        {manga.coverPath ? (
          <img
            src={manga.coverPath}
            alt={manga.title}
            className="aspect-3/4 w-full rounded-xl object-cover border"
          />
        ) : (
          <div className="flex aspect-3/4 w-full items-center justify-center rounded-xl bg-muted">
            <BookOpen
              className="size-16 text-muted-foreground/50"
              aria-hidden="true"
            />
          </div>
        )}
      </div>

      <div className="flex-1 space-y-4">
        <div className="flex items-start gap-3">
          <h1 className="text-3xl font-bold leading-tight text-gray-800">
            {manga.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-muted-foreground">
            <UserRoundPen className="size-5 inline-block" />
          </span>
          {authors.length > 0 ? (
            authors.map((author) => (
              <Badge key={author.id} variant="secondary">
                {author.name}
              </Badge>
            ))
          ) : (
            <Badge variant="secondary">Not specified</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-muted-foreground">
            <Tags className="size-5 inline-block" />
          </span>
          {genres.length > 0 ? (
            genres.map((genre) => (
              <Badge key={genre.id} variant="secondary">
                {genre.name}
              </Badge>
            ))
          ) : (
            <Badge variant="secondary">Not specified</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-muted-foreground">
            <Info className="size-5 inline-block" />
          </span>
          <p>
            <Badge
              variant={getStatusVariant(manga.status)}
              className="capitalize"
            >
              {manga.status}
            </Badge>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-muted-foreground">
            <Bookmark className="size-5 inline-block" />
          </span>
          <Select
            value={manga.readingFlag ?? ''}
            onValueChange={(value: string) => { 
              const flag = value === '' ? null : (value as ReadingFlag)
              updateFlag.mutate({ mangaId: manga.id, flag })
            }}
            disabled={updateFlag.isPending}
          >
            <SelectTrigger className="w-40 rounded-full cursor-pointer">
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">None</SelectItem>
              {READING_FLAGS.map((flag) => (
                <SelectItem key={flag} value={flag} className="capitalize">
                  {getReadingFlagLabel(flag)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {manga.description && (
          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Description:</span>{' '}
            <p className="text-sm leading-relaxed text-muted-foreground">
              {manga.description}
            </p>
          </div>
        )}

        {manga.alternativeTitles.length > 0 && (
          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Also known as:</span>{' '}
            <p className="text-sm leading-relaxed text-muted-foreground">
              {manga.alternativeTitles.join(', ')}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
