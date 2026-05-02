'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { StructuredExamBuilder } from '@/components/structured-exam-builder'
import { ManualTestBuilder } from '@/components/manual-test-builder'
import { AdminPdfTestUpload } from '@/components/admin-pdf-test-upload'

const MODES = [
  {
    id: 'structured',
    title: 'Cấu trúc chuẩn',
    description: 'Tạo đề theo mẫu 3 phần, có AI hỗ trợ và ngân hàng câu hỏi.',
  },
  {
    id: 'manual',
    title: 'Tự chọn thủ công',
    description: 'Thêm câu hỏi thủ công và upload đề PDF/Word trong cùng một giao diện.',
  },
] as const

export function AdminTestModeSelector() {
  const [mode, setMode] = useState<'structured' | 'manual'>('structured')

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Chọn cách tạo đề</h2>
            <p className="text-sm text-muted-foreground">Ngân hàng câu hỏi gồm admin và nguồn trên mạng. Chọn một trong các phương án để bắt đầu.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {MODES.map((option) => (
              <Button
                key={option.id}
                variant={mode === option.id ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setMode(option.id)}
              >
                {option.title}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 rounded-xl border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">{MODES.find((item) => item.id === mode)?.description}</p>
        </div>

        {mode === 'structured' && <StructuredExamBuilder />}
        {mode === 'manual' && (
          <div className="space-y-6">
            <ManualTestBuilder />
            <AdminPdfTestUpload />
          </div>
        )}
      </div>
    </div>
  )
}
