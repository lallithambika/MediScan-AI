import { FileUpload } from "./FileUpload"

type UploadComponentProps = {
  isLoading: boolean
  progress: number
  onClientError: (message: string) => void
  onScan: (file: File, shouldUploadImage: boolean) => Promise<void>
  onIngestLab?: (file: File) => Promise<void>
}

export function UploadComponent({ isLoading, progress, onClientError, onScan, onIngestLab }: UploadComponentProps) {
  return (
    <FileUpload
      isLoading={isLoading}
      progress={progress}
      onClientError={onClientError}
      onScan={onScan}
      onIngestLab={onIngestLab}
    />
  )
}
