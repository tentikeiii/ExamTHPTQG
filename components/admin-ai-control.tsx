'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface AiConfig {
  id: string
  sort_mode: 'closest_score' | 'highest_benchmark_first'
  danger_threshold: number
  fit_threshold: number
}

interface AdminAiControlProps {
  config: AiConfig | null
}

export function AdminAiControl({ config }: AdminAiControlProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    sort_mode: config?.sort_mode || 'closest_score',
    danger_threshold: String(config?.danger_threshold ?? 0.5),
    fit_threshold: String(config?.fit_threshold ?? 2.0),
  })

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const payload = {
      sort_mode: form.sort_mode,
      danger_threshold: Number(form.danger_threshold),
      fit_threshold: Number(form.fit_threshold),
      updated_at: new Date().toISOString(),
    }

    const query = config
      ? supabase.from('ai_scoring_configs').update(payload).eq('id', config.id)
      : supabase.from('ai_scoring_configs').insert(payload)

    const { error: updateError } = await query
    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    await supabase.from('ai_audit_logs').insert({
      action: 'update_ai_scoring_config',
      payload,
    })

    router.refresh()
    setLoading(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI supervision</CardTitle>
        <CardDescription>
          Điều chỉnh ngưỡng phân nhóm và logic sắp xếp gợi ý ngành cho user.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label>Logic sắp xếp kết quả</Label>
            <Select
              value={form.sort_mode}
              onValueChange={(value) => setForm((prev) => ({ ...prev, sort_mode: value as 'closest_score' | 'highest_benchmark_first' }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="closest_score">Ưu tiên gần điểm nhất</SelectItem>
                <SelectItem value="highest_benchmark_first">Ưu tiên điểm chuẩn cao hơn</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="danger_threshold">Ngưỡng nguy hiểm (điểm)</Label>
              <Input
                id="danger_threshold"
                type="number"
                min="0"
                step="0.1"
                value={form.danger_threshold}
                onChange={(e) => setForm((prev) => ({ ...prev, danger_threshold: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fit_threshold">Ngưỡng vừa sức (điểm)</Label>
              <Input
                id="fit_threshold"
                type="number"
                min="0.2"
                step="0.1"
                value={form.fit_threshold}
                onChange={(e) => setForm((prev) => ({ ...prev, fit_threshold: e.target.value }))}
              />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? 'Đang lưu...' : 'Lưu cấu hình AI'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
