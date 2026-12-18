/**
 * 登录 / 注册页：同一页面切换两种模式，深色主题与站内一致。
 * 校验规则对齐后端 validators（用户名 3-32 位字母/数字/下划线，密码 8-128 位）。
 * 成功后回到来源页（location.state.from）或首页。
 */
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import {
  CaretLeftIcon,
  EyeIcon,
  EyeSlashIcon,
  LockKeyIcon,
  UserIcon,
  XIcon,
} from '@phosphor-icons/react'
import { useAuth } from '@/hooks/useAuth'
import { ApiRequestError } from '@/api/client'
import { tokenStore } from '@/api/token'

type Mode = 'login' | 'register'
type FieldErrors = { username?: string; password?: string }

/** 后端错误码 → 友好文案 */
function messageOf(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) {
    const map: Record<string, string> = {
      INVALID_CREDENTIALS: '用户名或密码错误',
      USERNAME_TAKEN: '用户名已被占用',
      REGISTRATION_DISABLED: '注册已关闭，请联系管理员',
      RATE_LIMITED: '请求过于频繁，请稍后再试',
      ACCOUNT_DISABLED: '账号已被禁用',
      ACCOUNT_LOCKED: '登录失败次数过多，请稍后再试',
    }
    return map[error.code] ?? error.message ?? fallback
  }
  return fallback
}

export function AuthPage({ mode: initialMode }: { mode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [username, setUsername] = useState(() => tokenStore.getLastUsername() ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [failure, setFailure] = useState<string | null>(null)
  useDocumentMeta(mode === 'login' ? '登录' : '注册')

  const navigate = useNavigate()
  const location = useLocation()
  const { login, register, isLoggingIn, isRegistering } = useAuth()
  const submitting = isLoggingIn || isRegistering
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const switchMode = (next: Mode) => {
    setMode(next)
    setErrors({})
    setFailure(null)
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (submitting) return
    const name = username.trim()
    const nextErrors: FieldErrors = {}
    if (!/^[a-zA-Z0-9_]{3,32}$/.test(name)) {
      nextErrors.username = '用户名需为 3-32 位字母、数字或下划线'
    }
    if (password.length < 8 || password.length > 128) {
      nextErrors.password = '密码需为 8-128 位'
    }
    setErrors(nextErrors)
    setFailure(null)
    if (Object.keys(nextErrors).length) return

    try {
      if (mode === 'login') await login({ username: name, password })
      else await register({ username: name, password })
      navigate(from, { replace: true })
    } catch (err) {
      setFailure(messageOf(err, mode === 'login' ? '登录失败，请稍后重试' : '注册失败，请稍后重试'))
    }
  }

  const isLogin = mode === 'login'

  return (
    <div className="page-in flex min-h-dvh items-center justify-center bg-bg px-[5vw] pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <button
          onClick={() => navigate(from, { replace: true })}
          aria-label="返回"
          className="mb-4 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-ink"
        >
          <CaretLeftIcon size={22} aria-hidden="true" />
        </button>

        <h1 className="text-2xl font-bold text-white">
          {isLogin ? '欢迎回来' : '创建账号'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {isLogin ? '登录后即可解锁会员、同步收藏与观看记录' : '注册账号，畅享全站短剧'}
        </p>

        <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4" noValidate>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="username">
              用户名
            </label>
            <div className="flex h-12 items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-4 focus-within:border-accent">
              <UserIcon size={20} className="shrink-0 text-muted" aria-hidden="true" />
              <input
                id="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  if (errors.username) setErrors((s) => ({ ...s, username: undefined }))
                }}
                autoComplete="username"
                autoCapitalize="none"
                placeholder="3-32 位字母、数字或下划线"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/60"
              />
              {username && (
                <button
                  type="button"
                  onClick={() => {
                    setUsername('')
                    if (errors.username) setErrors((s) => ({ ...s, username: undefined }))
                  }}
                  aria-label="清除用户名"
                  tabIndex={-1}
                  className="shrink-0 rounded-full p-0.5 text-muted transition-colors hover:bg-white/10 hover:text-ink"
                >
                  <XIcon size={16} weight="bold" aria-hidden="true" />
                </button>
              )}
            </div>
            {errors.username && <p className="mt-1.5 text-xs text-accent">{errors.username}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="password">
              密码
            </label>
            <div className="flex h-12 items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-4 focus-within:border-accent">
              <LockKeyIcon size={20} className="shrink-0 text-muted" aria-hidden="true" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errors.password) setErrors((s) => ({ ...s, password: undefined }))
                }}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder="8-128 位密码"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? '隐藏密码' : '显示密码'}
                tabIndex={-1}
                className="shrink-0 rounded-full p-0.5 text-muted transition-colors hover:bg-white/10 hover:text-ink"
              >
                {showPassword
                  ? <EyeSlashIcon size={18} aria-hidden="true" />
                  : <EyeIcon size={18} aria-hidden="true" />}
              </button>
            </div>
            {errors.password && <p className="mt-1.5 text-xs text-accent">{errors.password}</p>}
          </div>

          {failure && (
            <p className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent">{failure}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 h-12 rounded-full bg-linear-to-r from-[#ff2d6f] to-[#ff6b9d] text-base font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? '处理中...' : isLogin ? '登录' : '注册'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {isLogin ? '还没有账号？' : '已有账号？'}{' '}
          <button
            onClick={() => switchMode(isLogin ? 'register' : 'login')}
            className="font-semibold text-accent transition-colors hover:text-accent-hover"
          >
            {isLogin ? '立即注册' : '返回登录'}
          </button>
        </p>

        <p className="mt-4 text-center text-xs text-muted/70">
          继续即表示同意 <Link to="/dashboard/policy" className="underline">服务条款与隐私政策</Link>
        </p>
      </div>
    </div>
  )
}
