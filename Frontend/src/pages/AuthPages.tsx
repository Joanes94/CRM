import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Eye, EyeOff } from 'lucide-react'

// ─── Shared card wrapper ──────────────────────────────────────
function AuthCard({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-tight">
            Merci<span className="text-primary">CRM</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{subtitle}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-8 shadow-sm">
          <h2 className="text-lg font-semibold mb-6">{title}</h2>
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── LOGIN ────────────────────────────────────────────────────
const loginSchema = z.object({
  email:    z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})
type LoginForm = z.infer<typeof loginSchema>

export function LoginPage() {
  const { login }   = useAuth()
  const navigate    = useNavigate()
  const [err, setErr] = useState('')
  const [showPwd, setShowPwd] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginForm) => {
    try {
      setErr('')
      await login(data.email, data.password)
      navigate('/')
    } catch (e: any) {
      setErr(e.response?.data?.error ?? 'Erreur de connexion')
    }
  }

  return (
    <AuthCard title="Connexion" subtitle="Bienvenue sur votre CRM">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="vous@email.fr" {...register('email')}
            className={errors.email ? 'border-destructive' : ''} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Mot de passe</Label>
          <div className="relative">
            <Input id="password" type={showPwd ? 'text' : 'password'} {...register('password')}
              className={errors.password ? 'border-destructive pr-10' : 'pr-10'} />
            <button type="button" onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        {err && <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{err}</p>}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Connexion…' : 'Se connecter'}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Pas encore de compte ?{' '}
          <Link to="/register" className="text-primary hover:underline">S'inscrire</Link>
        </p>
      </form>
    </AuthCard>
  )
}

// ─── REGISTER ─────────────────────────────────────────────────
const registerSchema = z.object({
  full_name: z.string().min(2, 'Nom requis (min 2 caractères)'),
  email:     z.string().email('Email invalide'),
  password:  z.string().min(8, 'Mot de passe trop court (min 8 caractères)'),
  confirm:   z.string(),
}).refine(d => d.password === d.confirm, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['confirm'],
})
type RegisterForm = z.infer<typeof registerSchema>

export function RegisterPage() {
  const { register: authRegister } = useAuth()
  const navigate  = useNavigate()
  const [err, setErr] = useState('')
  const [showPwd, setShowPwd] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<RegisterForm>({ resolver: zodResolver(registerSchema) })

  const onSubmit = async (data: RegisterForm) => {
    try {
      setErr('')
      await authRegister(data.email, data.password, data.full_name)
      navigate('/')
    } catch (e: any) {
      setErr(e.response?.data?.error ?? "Erreur lors de l'inscription")
    }
  }

  return (
    <AuthCard title="Créer un compte" subtitle="Commencez à gérer vos clients">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="full_name">Nom complet</Label>
          <Input id="full_name" placeholder="Jean Dupont" {...register('full_name')}
            className={errors.full_name ? 'border-destructive' : ''} />
          {errors.full_name && <p className="text-xs text-destructive">{errors.full_name.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="vous@email.fr" {...register('email')}
            className={errors.email ? 'border-destructive' : ''} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Mot de passe</Label>
          <div className="relative">
            <Input id="password" type={showPwd ? 'text' : 'password'} {...register('password')}
              className={errors.password ? 'border-destructive pr-10' : 'pr-10'} />
            <button type="button" onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirmer le mot de passe</Label>
          <Input id="confirm" type="password" {...register('confirm')}
            className={errors.confirm ? 'border-destructive' : ''} />
          {errors.confirm && <p className="text-xs text-destructive">{errors.confirm.message}</p>}
        </div>

        {err && <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{err}</p>}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Création…' : 'Créer mon compte'}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Déjà un compte ?{' '}
          <Link to="/login" className="text-primary hover:underline">Se connecter</Link>
        </p>
      </form>
    </AuthCard>
  )
}
