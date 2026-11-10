'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { signIn, signUp } from '@/lib/auth-client'
import { signInSchema, signUpSchema, type SignInInput, type SignUpInput } from '@/lib/validations'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Loader2, AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react'

// ── Inline styles for the editorial left panel ───────────────
// Using inline styles here to avoid Tailwind purging custom font vars
const displayFont  = { fontFamily: 'var(--font-display)' }
const displayItalic = { fontFamily: 'var(--font-display)', fontStyle: 'italic' as const }

// ── Sign In Form ──────────────────────────────────────────────

function SignInForm({ onSwitch }: { onSwitch: () => void }) {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const from         = searchParams.get('from') ?? '/dashboard'

  const [showPass,    setShowPass]    = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading,     setLoading]     = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } =
    useForm<SignInInput>({ resolver: zodResolver(signInSchema) })

  async function onSubmit(data: SignInInput) {
    setLoading(true)
    setServerError('')
    try {
      const { error } = await signIn.email({
        email:    data.email,
        password: data.password,
      })
      if (error) {
        setServerError('Incorrect email or password.')
        setLoading(false)
        return
      }
      router.push(from)
      router.refresh()
      // loading stays true — spinner persists through redirect
    } catch {
      setServerError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  async function handleDemoLogin() {
    setDemoLoading(true)
    setServerError('')
    try {
      const { error } = await signIn.email({
        email:    'demo@billr.app',
        password: 'demo123456',
      })
      if (error) {
        setServerError('Demo account unavailable — please try again.')
        setDemoLoading(false)
        return
      }
      router.push('/dashboard')
      router.refresh()
      // demoLoading stays true through redirect
    } catch {
      setServerError('Something went wrong. Please try again.')
      setDemoLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>

      {(loading || demoLoading) && (
        <div className="h-0.5 bg-stone-900 animate-pulse rounded" />
      )}

      {serverError && (
        <div className="flex items-center gap-2.5 rounded-lg bg-red-50 border
                        border-red-200 px-3.5 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {serverError}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-stone-700 text-sm font-medium">
          Email address
        </Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className={`h-11 bg-stone-50 border-stone-200 focus:border-stone-900
                      focus:ring-stone-900 placeholder:text-stone-400
                      ${errors.email ? 'border-red-400 focus:border-red-400 focus:ring-red-400' : ''}`}
          {...register('email')}
        />
        {errors.email && (
          <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password" className="text-stone-700 text-sm font-medium">
          Password
        </Label>
        <div className="relative">
          <Input
            id="password"
            type={showPass ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            className={`h-11 bg-stone-50 border-stone-200 focus:border-stone-900
                        focus:ring-stone-900 placeholder:text-stone-400 pr-10
                        ${errors.password ? 'border-red-400' : ''}`}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPass(p => !p)}
            aria-label={showPass ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400
                       hover:text-stone-600 transition-colors active:scale-95 duration-100
                       rounded focus-visible:outline-none focus-visible:ring-2
                       focus-visible:ring-stone-900"
          >
            {showPass
              ? <EyeOff className="h-4 w-4" />
              : <Eye    className="h-4 w-4" />
            }
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
        )}
      </div>

      <Button
        type="submit"
        disabled={loading || demoLoading}
        className={`w-full h-11 bg-stone-900 hover:bg-stone-800 text-white
                    font-medium tracking-wide transition-all duration-150
                    flex items-center justify-center gap-2 disabled:opacity-60
                    ${!loading ? 'active:scale-95' : ''}`}
      >
        {loading
          ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in...</>
          : <>Sign in <ArrowRight className="h-4 w-4" /></>
        }
      </Button>

      <p className="text-center text-sm text-stone-500">
        No account?{' '}
        <button
          type="button"
          onClick={onSwitch}
          className="font-medium text-stone-900 underline underline-offset-2
                     hover:text-stone-600 transition-colors active:scale-95 duration-100"
        >
          Create one free
        </button>
      </p>

      {/* Demo login */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-stone-200" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs text-stone-400">or</span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={loading || demoLoading}
        className="w-full h-10 rounded-lg border border-stone-200 bg-white
                   text-sm text-stone-500 hover:text-stone-900 hover:bg-stone-50
                   transition-colors active:scale-95 duration-100
                   flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {demoLoading
          ? <><Loader2 className="h-4 w-4 animate-spin" /> Loading demo...</>
          : 'Try demo account →'
        }
      </button>

    </form>
  )
}

// ── Sign Up Form ──────────────────────────────────────────────

function SignUpForm({ onSwitch }: { onSwitch: () => void }) {
  const router = useRouter()
  const [showPass,    setShowPass]    = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading,     setLoading]     = useState(false)

  const { register, handleSubmit, formState: { errors } } =
    useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) })

  async function onSubmit(data: SignUpInput) {
    setLoading(true)
    setServerError('')
    try {
      const { error } = await signUp.email({
        name:     data.name,
        email:    data.email,
        password: data.password,
      })
      if (error) {
        setServerError(
          error.message?.includes('already exists')
            ? 'An account with this email already exists.'
            : 'Something went wrong. Please try again.'
        )
        setLoading(false)
        return
      }
      router.push('/dashboard')
      router.refresh()
      // loading stays true — spinner persists through redirect
    } catch {
      setServerError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>

      {loading && (
        <div className="h-0.5 bg-stone-900 animate-pulse rounded" />
      )}

      {serverError && (
        <div className="flex items-center gap-2.5 rounded-lg bg-red-50 border
                        border-red-200 px-3.5 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {serverError}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="name" className="text-stone-700 text-sm font-medium">
          Your name
        </Label>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          placeholder="Atiq Asef"
          className={`h-11 bg-stone-50 border-stone-200 focus:border-stone-900
                      focus:ring-stone-900 placeholder:text-stone-400
                      ${errors.name ? 'border-red-400' : ''}`}
          {...register('name')}
        />
        {errors.name && (
          <p className="text-xs text-red-600">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="su-email" className="text-stone-700 text-sm font-medium">
          Email address
        </Label>
        <Input
          id="su-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className={`h-11 bg-stone-50 border-stone-200 focus:border-stone-900
                      focus:ring-stone-900 placeholder:text-stone-400
                      ${errors.email ? 'border-red-400' : ''}`}
          {...register('email')}
        />
        {errors.email && (
          <p className="text-xs text-red-600">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="su-password" className="text-stone-700 text-sm font-medium">
          Password
        </Label>
        <div className="relative">
          <Input
            id="su-password"
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className={`h-11 bg-stone-50 border-stone-200 focus:border-stone-900
                        focus:ring-stone-900 placeholder:text-stone-400 pr-10
                        ${errors.password ? 'border-red-400' : ''}`}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPass(p => !p)}
            aria-label={showPass ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400
                       hover:text-stone-600 transition-colors active:scale-95 duration-100
                       rounded focus-visible:outline-none focus-visible:ring-2
                       focus-visible:ring-stone-900"
          >
            {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-red-600">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm" className="text-stone-700 text-sm font-medium">
          Confirm password
        </Label>
        <div className="relative">
          <Input
            id="confirm"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat password"
            className={`h-11 bg-stone-50 border-stone-200 focus:border-stone-900
                        focus:ring-stone-900 placeholder:text-stone-400 pr-10
                        ${errors.confirm ? 'border-red-400' : ''}`}
            {...register('confirm')}
          />
          <button
            type="button"
            onClick={() => setShowConfirm(p => !p)}
            aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400
                       hover:text-stone-600 transition-colors active:scale-95 duration-100
                       rounded focus-visible:outline-none focus-visible:ring-2
                       focus-visible:ring-stone-900"
          >
            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.confirm && (
          <p className="text-xs text-red-600">{errors.confirm.message}</p>
        )}
      </div>

      <Button
        type="submit"
        disabled={loading}
        className={`w-full h-11 bg-stone-900 hover:bg-stone-800 text-white
                    font-medium tracking-wide transition-all duration-150
                    flex items-center justify-center gap-2 mt-1 disabled:opacity-60
                    ${!loading ? 'active:scale-95' : ''}`}
      >
        {loading
          ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account...</>
          : <>Create free account <ArrowRight className="h-4 w-4" /></>
        }
      </Button>

      <p className="text-center text-sm text-stone-500">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSwitch}
          className="font-medium text-stone-900 underline underline-offset-2
                     hover:text-stone-600 transition-colors active:scale-95 duration-100"
        >
          Sign in
        </button>
      </p>

    </form>
  )
}

// ── Main Page ─────────────────────────────────────────────────

export default function LoginPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')

  return (
    <div className="min-h-screen flex">

      {/* ── Left panel — editorial dark ── */}
      <div
        className="hidden lg:flex lg:w-[45%] flex-col justify-between
                   bg-stone-950 px-12 py-12 relative overflow-hidden"
      >
        {/* Subtle grid texture */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
          }}
        />

        {/* Logo */}
        <div className="relative z-10">
          <span
            className="text-white text-2xl font-bold tracking-tight"
            style={displayFont}
          >
            Billr
          </span>
        </div>

        {/* Hero text */}
        <div className="relative z-10 space-y-8">
          {/* Large number */}
          <div>
            <span
              className="text-[7rem] leading-none text-stone-100 select-none"
              style={displayItalic}
            >
              60
            </span>
            <span
              className="block text-stone-500 text-lg tracking-wide -mt-2"
              style={displayFont}
            >
              seconds to a sent invoice
            </span>
          </div>

          {/* Feature list */}
          <div className="space-y-4">
            {[
              ['Mushak-6.3', 'VAT challan on the PDF when enabled'],
              ['Payoneer + Wise + bKash', 'printed on every invoice'],
              ['Text fill (demo)', 'rule-based parser, not a live AI model'],
            ].map(([bold, rest]) => (
              <div key={bold} className="flex items-start gap-3">
                <div className="w-1 h-1 rounded-full bg-stone-500 mt-2 flex-shrink-0" />
                <p className="text-stone-400 text-sm leading-relaxed">
                  <span className="text-stone-200 font-medium">{bold}</span>
                  {' — '}{rest}
                </p>
              </div>
            ))}
          </div>

          {/* Social proof line */}
          <p className="text-xs text-stone-600 leading-relaxed border-t border-stone-800 pt-6">
            Built for Bangladeshi freelancers billing global clients.
            <br />Not US businesses. Not big agencies. You.
          </p>
        </div>

        {/* Free tier callout */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border
                          border-stone-700 px-4 py-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-stone-400 text-xs">
              Free for 5 invoices/month · No card needed
            </span>
          </div>
        </div>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex flex-col justify-center px-6 py-12
                      sm:px-12 lg:px-16 bg-white">
        <div className="w-full max-w-sm mx-auto">

          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            <span
              className="text-stone-900 text-2xl font-bold"
              style={displayFont}
            >
              Billr
            </span>
          </div>

          {/* Form header */}
          <div className="mb-8">
            <h2
              className="text-2xl text-stone-900 mb-1"
              style={displayFont}
            >
              {mode === 'signin' ? 'Welcome back' : 'Start for free'}
            </h2>
            <p className="text-sm text-stone-500">
              {mode === 'signin'
                ? 'Sign in to your Billr account'
                : '5 invoices/month free — no card required'
              }
            </p>
          </div>

          {/* Tab toggle */}
          <div className="flex rounded-lg bg-stone-100 p-1 mb-7">
            {(['signin', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 rounded-md py-2 text-sm font-medium
                            transition-all duration-150 active:scale-95
                            ${mode === m
                              ? 'bg-white text-stone-900 shadow-sm'
                              : 'text-stone-500 hover:text-stone-700'
                            }`}
              >
                {m === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          {/* Form — animated swap */}
          <div
            key={mode}
            className="animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            {mode === 'signin'
              ? <SignInForm onSwitch={() => setMode('signup')} />
              : <SignUpForm onSwitch={() => setMode('signin')} />
            }
          </div>

        </div>
      </div>

    </div>
  )
}