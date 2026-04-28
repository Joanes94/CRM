import { useEffect, ReactNode } from 'react'
import { useForm, FieldValues, DefaultValues, Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ZodSchema } from 'zod'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

export type FieldDef<T extends FieldValues> = {
  name: Path<T>
  label: string
  type?: 'text' | 'email' | 'tel' | 'number' | 'textarea' | 'select'
  options?: { value: string; label: string }[]
  placeholder?: string
  span?: 1 | 2
}

interface ResourceModalProps<T extends FieldValues> {
  open: boolean
  onClose: () => void
  title: string
  schema: ZodSchema<T>
  fields: FieldDef<T>[]
  defaultValues?: DefaultValues<T>
  initialData?: Partial<T>
  onSubmit: (data: T) => Promise<void>
  isLoading?: boolean
  footer?: ReactNode
}

export default function ResourceModal<T extends FieldValues>({
  open, onClose, title, schema, fields, defaultValues,
  initialData, onSubmit, isLoading, footer
}: ResourceModalProps<T>) {
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  useEffect(() => {
    if (open) {
      reset({ ...defaultValues, ...initialData } as DefaultValues<T>)
    }
  }, [open, initialData])

  const handleClose = () => { reset(); onClose() }

  const submit = handleSubmit(async (data) => {
    await onSubmit(data)
    handleClose()
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            {fields.map((f) => {
              const error = (errors as any)[f.name]?.message as string | undefined
              const colSpan = f.span === 2 ? 'col-span-2' : 'col-span-1'

              return (
                <div key={String(f.name)} className={`space-y-1.5 ${colSpan}`}>
                  <Label htmlFor={String(f.name)}>{f.label}</Label>

                  {f.type === 'select' ? (
                    <Select
                      onValueChange={(v) => setValue(f.name, v as any)}
                      defaultValue={(initialData as any)?.[f.name]}
                    >
                      <SelectTrigger id={String(f.name)} className={error ? 'border-destructive' : ''}>
                        <SelectValue placeholder={f.placeholder ?? `Choisir…`} />
                      </SelectTrigger>
                      <SelectContent>
                        {f.options?.map(o => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : f.type === 'textarea' ? (
                    <Textarea
                      id={String(f.name)}
                      placeholder={f.placeholder}
                      className={error ? 'border-destructive' : ''}
                      {...register(f.name)}
                      rows={3}
                    />
                  ) : (
                    <Input
                      id={String(f.name)}
                      type={f.type ?? 'text'}
                      placeholder={f.placeholder}
                      className={error ? 'border-destructive' : ''}
                      {...register(f.name, { valueAsNumber: f.type === 'number' })}
                    />
                  )}

                  {error && <p className="text-xs text-destructive">{error}</p>}
                </div>
              )
            })}
          </div>

          <DialogFooter className="pt-2">
            {footer}
            <Button type="button" variant="outline" onClick={handleClose}>Annuler</Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
