import { useMutation } from '@tanstack/react-query'
import { uploadCover } from '#/services/api/fileApi'
import type { UploadFileResponse } from '#/services/api/fileApi'
import { toast } from 'sonner'

export function useCoverUpload() {
  return useMutation<UploadFileResponse, Error, File>({
    mutationFn: (file: File) => uploadCover(file),
    onError: (error) => {
      console.error('Error uploading cover:', error)
      toast.error('Failed to upload cover. Please try again.')
    },
    onSuccess: () => {
      toast.success('Cover uploaded successfully.')
    },
  })
}
