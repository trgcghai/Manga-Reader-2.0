import { useState } from 'react'
import { Info } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog'
import { useMetadataPreferences } from '#/stores/rootStore'

export function MetadataSourceNotice() {
  const hidden = useMetadataPreferences((state) => state.hideSourceNotice)
  const setHidden = useMetadataPreferences((state) => state.setHideSourceNotice)
  const [open, setOpen] = useState<boolean | undefined>(undefined)
  return (
    <Dialog open={open ?? !hidden} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="About external metadata sources"
          title="About external metadata sources"
        >
          <Info />
        </Button>
      </DialogTrigger>
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Use trusted metadata sources</DialogTitle>
          <DialogDescription asChild>
            <div className="grid gap-3">
              <p>
                When you search, the server contacts the URL you configure and
                sends the search title if the URL includes{' '}
                <code>{'{title}'}</code>. It resolves the hostname and checks
                for a public IP address before connecting.
              </p>
              <p>
                You are responsible for the URLs you add. Check who operates
                each API and what JSON or HTML it returns before using it. A
                public address alone cannot establish that its content is safe.
              </p>
              <p>
                You use external sources at your own risk. The application takes
                no responsibility for harm caused by third-party content,
                vulnerabilities, or malware.
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={hidden}
            onChange={(event) => {
              setOpen(true)
              setHidden(event.target.checked)
            }}
          />
          Don’t show this again
        </label>
        <DialogFooter>
          <DialogClose asChild>
            <Button>Got it</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
