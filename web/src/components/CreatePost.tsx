import React, { useRef, useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'

interface CreatePostProps {
  onPostCreated: (post: any) => void
}

const CreatePost: React.FC<CreatePostProps> = ({ onPostCreated }) => {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [files, setFiles] = useState<{ file: File; preview: string; type: 'image'; compressionLabel?: string }[]>([])
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px'
    }
  }, [text])

  const handleFileSelect = (incoming: FileList | null) => {
    if (!incoming) return
    const newFiles = Array.from(incoming)
    for (const file of newFiles) {
      const type = 'image'
      const preview = URL.createObjectURL(file)
      setFiles((prev) => [...prev, { file, preview, type }])
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    handleFileSelect(e.dataTransfer.files)
  }

  const removeFile = (index: number) => {
    setFiles((prev) => {
      URL.revokeObjectURL(prev[index].preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async () => {
    if (!text.trim() && files.length === 0) {
      setError('Please add text or media')
      return
    }

    setUploading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('text', text)
      files.forEach((f) => formData.append('media', f.file))

      const token = localStorage.getItem('fc_token') || ''
      const response = await axios.post('/api/posts', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100)),
      })

      const created = response.data?.data || response.data

      // Annotate uploaded files with compression labels from the server response
      if (created?.media?.length) {
        setFiles(prev => prev.map((f, i) => ({
          ...f,
          compressionLabel: created.media[i]?.compressionLabel,
        })))
      }

      onPostCreated(created)
      setText('')
      setFiles([])
      setProgress(0)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create post')
    } finally {
      setUploading(false)
    }
  }

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()

  return (
    <div
      className="post-composer card"
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      style={isDragging ? { borderColor: 'var(--color-gold)', boxShadow: 'var(--shadow-accent)' } : undefined}
    >
      <div className="post-composer-row">
        <div className="avatar avatar-md">{initials}</div>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 2000))}
          placeholder="Share what you're working on..."
          style={{
            flex: 1,
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-surface)',
            border: '1px solid rgba(201, 168, 76, 0.1)',
            color: 'var(--color-text)',
            fontFamily: 'var(--font-body)',
            fontSize: '14px',
            resize: 'none',
            minHeight: '80px',
          }}
        />
      </div>

      <div style={{ fontSize: '12px', color: 'var(--color-muted)', margin: '8px 0', paddingLeft: '48px' }}>
        {text.length} / 2000
      </div>

      {files.length > 0 && (
        <div style={{ padding: '12px', background: 'var(--color-surface)', borderRadius: 'var(--radius-md)', marginBottom: '12px', marginLeft: '48px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: '8px' }}>
            {files.map((f, i) => (
              <div
                key={i}
                style={{
                  position: 'relative',
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  background: 'var(--color-surface2)',
                  aspectRatio: '1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img src={f.preview} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                {/* Compression stat badge — appears after upload completes */}
                {f.compressionLabel && (
                  <div style={{
                    position: 'absolute', bottom: 4, left: 0, right: 0,
                    textAlign: 'center',
                    background: 'rgba(45,201,160,0.9)',
                    color: '#000', fontSize: 10, fontWeight: 700, padding: '2px 4px',
                  }}>
                    ✓ {f.compressionLabel}
                  </div>
                )}
                <button
                  onClick={() => removeFile(i)}
                  style={{
                    position: 'absolute',
                    top: '4px',
                    right: '4px',
                    background: 'var(--color-red)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="error-msg" style={{ marginBottom: '12px', marginLeft: '48px' }}>
          {error}
        </div>
      )}

      {uploading && (
        <div style={{ marginBottom: '12px', marginLeft: '48px' }}>
          <div style={{ fontSize: '12px', color: 'var(--color-muted)', marginBottom: '4px' }}>
            Uploading... {progress}%
          </div>
          <div style={{ width: '100%', height: '4px', background: 'var(--color-surface)', borderRadius: '2px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, var(--color-gold), var(--color-gold2))',
                width: `${progress}%`,
                transition: 'width 0.2s',
              }}
            />
          </div>
        </div>
      )}

      <div className="post-composer-actions" style={{ marginLeft: '48px' }}>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleInputChange}
          accept="image/*"
          style={{ display: 'none' }}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--color-gold)',
            cursor: 'pointer',
            fontSize: '16px',
            marginRight: '12px',
            opacity: uploading ? 0.5 : 1,
          }}
        >
          📷 Photo
        </button>

        <button
          onClick={handleSubmit}
          disabled={uploading || (!text.trim() && files.length === 0)}
          className="btn btn-primary"
          style={{ opacity: uploading || (!text.trim() && files.length === 0) ? 0.6 : 1 }}
        >
          {uploading ? 'Posting...' : 'Post'}
        </button>
      </div>
    </div>
  )
}

export default CreatePost
