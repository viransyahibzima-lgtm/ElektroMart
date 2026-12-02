'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Upload, X, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { mediaSrc } from '@/lib/media'

interface Props {
  images: string[]
  onChange: (images: string[]) => void
  folder?: 'products' | 'content'
  multiple?: boolean
  hint?: string
}

export default function ImageUploader({
  images,
  onChange,
  folder = 'products',
  multiple = true,
  hint,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(0)

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const picked = Array.from(files)
    setUploading(picked.length)

    const results: string[] = []
    for (const file of picked) {
      try {
        const body = new FormData()
        body.append('file', file)
        body.append('folder', folder)
        const res = await fetch('/api/admin/upload', { method: 'POST', body })
        const data = await res.json()
        if (!res.ok) throw new Error(data?.error ?? 'Upload gagal')
        results.push(data.url as string)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Upload gagal')
      } finally {
        setUploading(n => n - 1)
      }
    }

    if (results.length > 0) {
      if (multiple) onChange([...images, ...results])
      else onChange([results[0]])
    }
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {images.map((url, i) => (
          <div key={`${url}-${i}`} className="relative aspect-square rounded-lg overflow-hidden border border-surface-border bg-surface group">
            <Image src={mediaSrc(url)} alt={`Gambar ${i + 1}`} fill className="object-cover" unoptimized />
            <button
              type="button"
              onClick={() => onChange(images.filter((_, idx) => idx !== i))}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Hapus gambar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            {i === 0 && (
              <span className="absolute bottom-1 left-1 text-[10px] font-bold bg-brand text-white rounded px-1.5 py-0.5">
                Utama
              </span>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading > 0}
          className="aspect-square rounded-lg border-2 border-dashed border-gray-300 hover:border-brand hover:bg-orange-50/50 transition-colors flex flex-col items-center justify-center gap-1.5 text-gray-500 disabled:opacity-60"
        >
          {uploading > 0 ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-brand" />
              <span className="text-xs">Mengunggah...</span>
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              <span className="text-xs font-medium">Pilih Foto</span>
            </>
          )}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        className="hidden"
        onChange={e => handleFiles(e.target.files)}
      />

      <p className="text-xs text-gray-400 mt-2">
        {hint ?? 'JPG/PNG/WEBP maksimal 5 MB. Foto disimpan di server lokal sekaligus Supabase Storage.'}
      </p>
    </div>
  )
}
