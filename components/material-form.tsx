'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { UploadCloud, File, X } from 'lucide-react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

interface MaterialFormProps {
  material?: {
    id: string
    subject: string
    topic: string
    title: string
    category: string
    url: string
    description?: string
    duration?: number
    tags?: string[]
    status?: string
    year?: string
  }
}

const subjects = [
  { value: 'Toán', label: 'Toán' },
  { value: 'Lý', label: 'Vật lý' },
  { value: 'Hóa', label: 'Hóa học' },
  { value: 'Anh', label: 'Tiếng Anh' },
  { value: 'Văn', label: 'Ngữ Văn' },
]

// Cập nhật lại phân loại theo yêu cầu mới
const categories = [
  { value: 'Đề thi', label: 'Đề thi' },
  { value: 'Bài tập', label: 'Bài tập' },
  { value: 'Tài liệu', label: 'Tài liệu' },
  { value: 'Đáp án', label: 'Đáp án' },
]

const topicsBySubject: Record<string, string[]> = {
  'Toán': ['Hàm số', 'Giới hạn', 'Đạo hàm', 'Tích phân', 'Hình không gian', 'Xác suất'],
  'Lý': ['Dao động cơ', 'Sóng cơ', 'Điện xoay chiều', 'Quang học', 'Vật lý hạt nhân'],
  'Hóa': ['Este - Lipit', 'Cacbohidrat', 'Amino axit', 'Kim loại kiềm'],
  'Anh': ['Ngữ pháp', 'Từ vựng', 'Đọc hiểu', 'Trọng âm'],
  'Văn': ['Nghị luận văn học', 'Nghị luận xã hội', 'Đọc hiểu'],
}

const subjectToDb: Record<string, 'math' | 'physics' | 'chemistry'> = {
  Toán: 'math',
  Lý: 'physics',
  Hóa: 'chemistry',
}

const categoryToDb: Record<string, 'theory' | 'exam_practice' | 'formula' | 'sample_exercise'> = {
  'Đề thi': 'exam_practice',
  'Bài tập': 'sample_exercise',
  'Tài liệu': 'theory',
  'Đáp án': 'formula',
}

const dbToSubject: Record<string, string> = {
  math: 'Toán',
  physics: 'Lý',
  chemistry: 'Hóa',
}

const dbToCategory: Record<string, string> = {
  theory: 'Tài liệu',
  exam_practice: 'Đề thi',
  formula: 'Đáp án',
  sample_exercise: 'Bài tập',
}

export function MaterialForm({ material }: MaterialFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // State xử lý File kéo thả
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const [formData, setFormData] = useState({
    subject: material?.subject ? (dbToSubject[material.subject] || material.subject) : '',
    topic: material?.topic || '',
    title: material?.title || '',
    category: material?.category ? (dbToCategory[material.category] || material.category) : 'Tài liệu',
    year: material?.year || '2025',
    duration: material?.duration || '',
    tags: material?.tags?.join(', ') || '', // Nhập tag cách nhau bằng dấu phẩy
    status: material?.status || 'draft',
    url: material?.url || '',
    description: material?.description || '',
  })

  // --- Logic xử lý Kéo thả File ---
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => setIsDragging(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setUploadFile(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadFile(e.target.files[0])
    }
  }
  // --------------------------------

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    let finalFileUrl = formData.url

    try {
      // 1. Nếu có chọn File mới -> Upload lên Supabase Storage
      if (uploadFile) {
        const formPayload = new FormData()
        formPayload.append('file', uploadFile)
        formPayload.append('year', formData.year)
        const uploadResponse = await fetch('/api/admin/materials/upload', {
          method: 'POST',
          body: formPayload,
        })
        const uploadPayload = await uploadResponse.json().catch(() => ({}))
        if (!uploadResponse.ok) {
          throw new Error(uploadPayload.error || 'Upload file thất bại.')
        }
        finalFileUrl = uploadPayload.url
      }

      if (!finalFileUrl) {
        throw new Error('Vui lòng tải lên tài liệu hoặc nhập URL đường dẫn!')
      }

      const dbSubject = subjectToDb[formData.subject]
      if (!dbSubject) {
        throw new Error('Vui lòng chọn môn hợp lệ (Toán, Lý, Hóa).')
      }
      const dbCategory = categoryToDb[formData.category] || 'theory'
      const normalizedTopic = formData.topic?.trim() || 'Tổng hợp'
      const fileType = finalFileUrl.toLowerCase().includes('.pdf') ? 'pdf' : 'note'

      // 2. Chẩn bị dữ liệu lưu DB
      const dataToSave = {
        title: formData.title,
        subject: dbSubject,
        topic: normalizedTopic,
        type: fileType,
        category: dbCategory,
        description: formData.description,
        url: finalFileUrl,
      }

      // 3. Insert hoặc Update Database
      if (material) {
        const { error: updateError } = await supabase
          .from('materials')
          .update(dataToSave)
          .eq('id', material.id)
        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase
          .from('materials')
          .insert(dataToSave)
        if (insertError) throw insertError
      }

      router.push('/admin/materials')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const availableTopics = formData.subject ? topicsBySubject[formData.subject] || [] : []
  const needsDuration = ['Đề thi', 'Bài tập'].includes(formData.category)

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm font-medium">{error}</div>}

      {/* --- KHU VỰC KÉO THẢ FILE --- */}
      <div className="space-y-2">
        <Label>Tài liệu đính kèm (PDF, Word, Excel, Ảnh)</Label>
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
            isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange}
            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
          />
          
          {uploadFile ? (
            <div className="flex flex-col items-center gap-2">
              <File className="w-10 h-10 text-primary" />
              <p className="font-medium text-sm">{uploadFile.name}</p>
              <p className="text-xs text-muted-foreground">{(uploadFile.size / 1024 / 1024).toFixed(2)} MB</p>
              <Button 
                variant="ghost" 
                size="sm" 
                className="mt-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={(e) => { e.stopPropagation(); setUploadFile(null) }}
              >
                <X className="w-4 h-4 mr-1" /> Gỡ bỏ
              </Button>
            </div>
          ) : formData.url ? (
             <div className="flex flex-col items-center gap-2">
              <File className="w-10 h-10 text-green-500" />
              <p className="font-medium text-sm text-green-600">Đã có file hiện tại</p>
              <p className="text-xs text-muted-foreground break-all max-w-[80%]">{formData.url}</p>
              <p className="text-xs text-primary mt-2">Nhấn hoặc kéo thả file mới vào đây để thay thế</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 pointer-events-none">
              <UploadCloud className="w-10 h-10 text-muted-foreground" />
              <p className="font-medium">Kéo thả file vào đây hoặc nhấn để chọn</p>
              <p className="text-xs text-muted-foreground">Hỗ trợ PDF, Word, Excel, Hình ảnh (Tối đa 50MB)</p>
            </div>
          )}
        </div>
      </div>

      {/* --- THÔNG TIN CƠ BẢN --- */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Phân loại</Label>
          <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
            <SelectTrigger id="category"><SelectValue placeholder="Chọn loại tài liệu" /></SelectTrigger>
            <SelectContent>
              {categories.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="subject">Môn học</Label>
          <Select value={formData.subject} onValueChange={(value) => setFormData({ ...formData, subject: value, topic: '' })}>
            <SelectTrigger id="subject"><SelectValue placeholder="Chọn môn học" /></SelectTrigger>
            <SelectContent>
              {subjects.map((s) => (<SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Tiêu đề tài liệu/đề thi</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="VD: Đề thi thử THPTQG 2025 môn Toán - Sở Hà Nội"
          required
        />
      </div>

      {/* --- SIÊU DỮ LIỆU (METADATA) --- */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="year">Năm học</Label>
          <Select value={formData.year} onValueChange={(value) => setFormData({ ...formData, year: value })}>
            <SelectTrigger id="year"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2023">2023</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="topic">Chủ đề (Tùy chọn)</Label>
          <Select value={formData.topic} onValueChange={(value) => setFormData({ ...formData, topic: value })} disabled={!formData.subject}>
            <SelectTrigger id="topic"><SelectValue placeholder="Chọn chủ đề" /></SelectTrigger>
            <SelectContent>
              {availableTopics.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>

        {/* Thời gian làm bài chỉ hiện ra nếu là Đề thi hoặc Bài tập */}
        {needsDuration && (
          <div className="space-y-2">
            <Label htmlFor="duration">Thời gian làm bài (Phút)</Label>
            <Input
              id="duration"
              type="number"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
              placeholder="VD: 90"
              required={needsDuration}
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="tags">Nhãn (Tags)</Label>
        <Input
          id="tags"
          value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          placeholder="Nhập các thẻ cách nhau bằng dấu phẩy. VD: thi thử, trọng tâm, vận dụng cao"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Mô tả thêm (Tùy chọn)</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Ghi chú thêm về tài liệu..."
          rows={3}
        />
      </div>

      {/* --- TRẠNG THÁI --- */}
      <div className="space-y-3 pt-4 border-t">
        <Label>Trạng thái</Label>
        <RadioGroup 
          value={formData.status} 
          onValueChange={(val) => setFormData({ ...formData, status: val })}
          className="flex flex-col space-y-1"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="published" id="r-pub" />
            <Label htmlFor="r-pub" className="cursor-pointer font-normal">Phát hành ngay (Học viên có thể thấy)</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="draft" id="r-draft" />
            <Label htmlFor="r-draft" className="cursor-pointer font-normal text-muted-foreground">Lưu nháp (Chỉ Admin thấy)</Label>
          </div>
        </RadioGroup>
      </div>

      {/* --- NÚT SUBMIT --- */}
      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={isSubmitting} className="min-w-[150px]">
          {isSubmitting && <Spinner className="mr-2 h-4 w-4" />}
          {material ? 'Lưu cập nhật' : 'Xác nhận tạo'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
          Hủy bỏ
        </Button>
      </div>
    </form>
  )
}