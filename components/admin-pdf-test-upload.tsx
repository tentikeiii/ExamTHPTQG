'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { UploadCloud, Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Subject = 'math' | 'physics' | 'chemistry'

export function AdminPdfTestUpload() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState<Subject>('math')
  const [topic, setTopic] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!file) {
      setError('Vui lòng chọn file PDF đề thi.')
      return
    }
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề đề thi.')
      return
    }

    setLoading(true)
    try {
      const uploadForm = new FormData()
      uploadForm.append('file', file)
      uploadForm.append('year', String(new Date().getFullYear()))
      const uploadRes = await fetch('/api/admin/materials/upload', {
        method: 'POST',
        body: uploadForm,
      })
      const uploadPayload = await uploadRes.json().catch(() => ({}))
      if (!uploadRes.ok) {
        throw new Error(uploadPayload.error || 'Upload PDF thất bại.')
      }

      const createRes = await fetch('/api/admin/materials/pdf-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          subject,
          topic: topic.trim() || 'Đề thi PDF',
          url: uploadPayload.url,
        }),
      })
      const createPayload = await createRes.json().catch(() => ({}))
      if (!createRes.ok) {
        throw new Error(createPayload.error || 'Không thể lưu thông tin đề PDF.')
      }

      setSuccess('Đã upload đề PDF thành công vào kho tài liệu.')
      setTitle('')
      setTopic('')
      setFile(null)
      if (fileRef.current) {
        fileRef.current.value = ''
      }
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi không xác định.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload đề thi PDF / Word</CardTitle>
        <CardDescription>
          Tải lên đề thi dạng PDF hoặc Word để lưu vào kho tài liệu và dùng làm nguồn câu hỏi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field>
            <FieldLabel>Tiêu đề đề thi</FieldLabel>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Đề thi thử Toán 2026 - Lần 1" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel>Môn học</FieldLabel>
              <Select value={subject} onValueChange={(value) => setSubject(value as Subject)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="math">Toán</SelectItem>
                  <SelectItem value="physics">Lý</SelectItem>
                  <SelectItem value="chemistry">Hóa</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Chủ đề</FieldLabel>
              <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="VD: Đề minh họa, Tổng hợp" />
            </Field>
          </div>
          <Field>
            <FieldLabel>File đề (PDF hoặc Word)</FieldLabel>
            <Input
              ref={fileRef}
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </Field>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-green-600">{success}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang upload...
              </>
            ) : (
              <>
                <UploadCloud className="mr-2 h-4 w-4" />
                Upload đề PDF
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
