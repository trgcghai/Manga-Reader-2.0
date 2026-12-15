import { useNavigate } from '@tanstack/react-router'
import { useDeleteManga } from '#/hooks/useManga'
import type { MangaResponse } from '#/services/api/mangaApi'
import { Button } from '#/components/ui/button'
import { Pencil, Trash2, Eye, RefreshCw } from 'lucide-react'
import type { MetadataSource } from '#/services/api/metadataApi'
import { useState } from 'react'
import { DeleteConfirmDialog } from '#/components/common/DeleteConfirmDialog'

const ActionsCell = ({
  manga,
  sources,
  onSync,
}: {
  manga: MangaResponse
  sources: MetadataSource[]
  onSync: (manga: MangaResponse) => void
}) => {
  const navigate = useNavigate()
  const deleteMutation = useDeleteManga()
  const [open, setOpen] = useState(false)

  return (
    <div className="flex items-center gap-2">
      {sources.length > 0 && (
        <span
          title={
            sources.some((s) => s.enabled)
              ? 'Sync metadata'
              : 'Enable a metadata source in Admin to sync.'
          }
        >
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Sync metadata"
            disabled={!sources.some((s) => s.enabled)}
            onClick={() => onSync(manga)}
          >
            <RefreshCw className="size-4" />
          </Button>
        </span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={(e) => {
          e.stopPropagation()
          navigate({
            to: '/admin/mangas/$id',
            params: { id: String(manga.id) },
          })
        }}
      >
        <Eye className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={(e) => {
          e.stopPropagation()
          navigate({
            to: '/admin/mangas/$id/edit',
            params: { id: String(manga.id) },
          })
        }}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-destructive hover:text-destructive"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="size-4" />
      </Button>
      <DeleteConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete Manga"
        entityName={manga.title}
        onConfirm={() => {
          deleteMutation.mutate(manga.id, {
            onSuccess: () => setOpen(false),
          })
        }}
        isPending={deleteMutation.isPending}
      />
    </div>
  )
}

export default ActionsCell
