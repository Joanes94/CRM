import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '@/hooks/useAuth'
import { useUpdateMe } from '@/hooks/useQueries'
import PageHeader from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import Avatar from '@/components/ui/AvatarInitials'
import { useState } from 'react'

const schema = z.object({
  full_name: z.string().min(2, 'Nom requis'),
  phone:     z.string().optional(),
  sexe:      z.enum(['Homme', 'Femme', 'Autre']).optional(),
})
type FormData = z.infer<typeof schema>

const pwdSchema = z.object({
  current_password: z.string().min(1),
  new_password:     z.string().min(8, 'Min 8 caractères'),
  confirm:          z.string(),
}).refine(d => d.new_password === d.confirm, { message: 'Mots de passe différents', path: ['confirm'] })
type PwdForm = z.infer<typeof pwdSchema>

export default function ProfilePage() {
  const { user } = useAuth()
  const updateMe = useUpdateMe()
  const [saved, setSaved] = useState(false)
  const [pwdMsg, setPwdMsg] = useState('')

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } =
    useForm<FormData>({
      resolver: zodResolver(schema),
      defaultValues: { full_name: user?.full_name, phone: user?.phone ?? '', sexe: user?.sexe },
    })

  const { register: regPwd, handleSubmit: handlePwd, reset: resetPwd, formState: { errors: pwdErrors, isSubmitting: isPwdSubmitting } } =
    useForm<PwdForm>({ resolver: zodResolver(pwdSchema) })

  const onSubmit = async (data: FormData) => {
    await updateMe.mutateAsync(data)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const onPwd = async (data: PwdForm) => {
    try {
      const api = await import('@/api/client').then(m => m.default)
      await api.patch('/auth/password', { current_password: data.current_password, new_password: data.new_password })
      setPwdMsg('Mot de passe mis à jour !')
      resetPwd()
      setTimeout(() => setPwdMsg(''), 3000)
    } catch (e: any) {
      setPwdMsg(e.response?.data?.error ?? 'Erreur')
    }
  }

  return (
    <div>
      <PageHeader title="Mon profil" description="Gérez vos informations personnelles." />

      <div className="p-6 max-w-xl space-y-6">
        {/* Profile card */}
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center gap-4 mb-6">
            <Avatar name={user?.full_name ?? 'U'} size="lg" />
            <div>
              <p className="font-semibold">{user?.full_name}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full mt-1 inline-block">
                {user?.role}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>Nom complet</Label>
                <Input {...register('full_name')} className={errors.full_name ? 'border-destructive' : ''} />
                {errors.full_name && <p className="text-xs text-destructive">{errors.full_name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Téléphone</Label>
                <Input {...register('phone')} placeholder="+33 6 12 34 56 78" type="tel" />
              </div>

              <div className="space-y-1.5">
                <Label>Genre</Label>
                <Select onValueChange={(v) => setValue('sexe', v as any)} defaultValue={user?.sexe}>
                  <SelectTrigger><SelectValue placeholder="Choisir…" /></SelectTrigger>
                  <SelectContent>
                    {['Homme', 'Femme', 'Autre'].map(v => (
                      <SelectItem key={v} value={v}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" size="sm" disabled={isSubmitting || updateMe.isPending}>
                {isSubmitting || updateMe.isPending ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
              {saved && <p className="text-sm text-emerald-600 dark:text-emerald-400">✓ Modifications sauvegardées</p>}
            </div>
          </form>
        </div>

        {/* Password change */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-medium mb-4">Changer le mot de passe</h3>
          <form onSubmit={handlePwd(onPwd)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Mot de passe actuel</Label>
              <Input type="password" {...regPwd('current_password')} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Nouveau mot de passe</Label>
                <Input type="password" {...regPwd('new_password')} className={pwdErrors.new_password ? 'border-destructive' : ''} />
                {pwdErrors.new_password && <p className="text-xs text-destructive">{pwdErrors.new_password.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Confirmer</Label>
                <Input type="password" {...regPwd('confirm')} className={pwdErrors.confirm ? 'border-destructive' : ''} />
                {pwdErrors.confirm && <p className="text-xs text-destructive">{pwdErrors.confirm.message}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" size="sm" variant="outline" disabled={isPwdSubmitting}>
                {isPwdSubmitting ? 'Mise à jour…' : 'Changer le mot de passe'}
              </Button>
              {pwdMsg && (
                <p className={`text-sm ${pwdMsg.includes('Erreur') || pwdMsg.includes('incorrect') ? 'text-destructive' : 'text-emerald-600'}`}>
                  {pwdMsg}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
