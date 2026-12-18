/**
 * 设置页（账号安全）：修改邮箱、修改密码。
 * 两个接口都需验证当前密码，错误码 INVALID_PASSWORD / EMAIL_TAKEN 单独提示。
 * 改密码成功后后端会撤销其它设备的会话，当前会话不受影响。
 */
import { useState, type FormEvent } from 'react'
import { EnvelopeIcon, GearIcon, KeyIcon } from '@phosphor-icons/react'
import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth'
import { ApiRequestError } from '@/api/client'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { authEntryPath } from '@/api/token'
import { Empty } from '@/components/common/Empty'

/** 后端错误码 → 友好文案 */
function messageOf(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) {
    const map: Record<string, string> = {
      INVALID_PASSWORD: '当前密码不正确',
      EMAIL_TAKEN: '该邮箱已被使用',
      RATE_LIMITED: '操作过于频繁，请稍后再试',
      UNAUTHORIZED: '登录已失效，请重新登录',
    }
    return map[error.code] ?? error.message ?? fallback
  }
  return fallback
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const isEmail = (v: string) => v.length <= 254 && EMAIL_RE.test(v)

const inputClass =
  'h-12 w-full rounded-xl border border-line bg-surface-2 px-4 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent'
const labelClass = 'mb-1.5 block text-xs font-medium text-muted'
const submitClass =
  'h-11 rounded-full bg-accent px-6 text-sm font-bold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60'

export function SettingsPanel() {
  useDocumentMeta('设置')
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const { changeEmail, changePassword, isChangingEmail, isChangingPassword } = useAuth()

  // 修改邮箱
  const [email, setEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [emailMsg, setEmailMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  // 修改密码
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const onEmailSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setEmailMsg(null)
    if (!isEmail(email.trim())) {
      setEmailMsg({ kind: 'err', text: '请输入有效的邮箱地址' })
      return
    }
    if (emailPassword.length < 8) {
      setEmailMsg({ kind: 'err', text: '密码至少 8 位' })
      return
    }
    try {
      await changeEmail({ password: emailPassword, email: email.trim() })
      setEmailMsg({ kind: 'ok', text: '邮箱修改成功' })
      setEmailPassword('')
    } catch (err) {
      setEmailMsg({ kind: 'err', text: messageOf(err, '修改邮箱失败，请稍后重试') })
    }
  }

  const onPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)
    if (currentPassword.length < 8 || newPassword.length < 8) {
      setPasswordMsg({ kind: 'err', text: '密码至少 8 位' })
      return
    }
    if (currentPassword === newPassword) {
      setPasswordMsg({ kind: 'err', text: '新密码需与当前密码不同' })
      return
    }
    try {
      await changePassword({ currentPassword, newPassword })
      setPasswordMsg({ kind: 'ok', text: '密码修改成功，其它设备已退出登录' })
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      setPasswordMsg({ kind: 'err', text: messageOf(err, '修改密码失败，请稍后重试') })
    }
  }

  if (!isAuthenticated) {
    return (
      <>
        <h1 className="mb-5 hidden text-2xl font-bold lg:block">设置</h1>
        <Empty
          icon={<GearIcon size={44} weight="regular" aria-hidden="true" />}
          text="登录后即可修改邮箱与密码"
          actionText="去登录"
          actionTo={authEntryPath()}
          actionState={{ from: '/dashboard/settings' }}
        />
      </>
    )
  }

  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">设置</h1>
      <div className="flex w-full flex-col gap-5">
        {/* 修改邮箱 */}
        <section className="rounded-2xl border border-line bg-surface p-5 lg:p-7">
          <div className="mb-1 flex items-center gap-2.5">
            <EnvelopeIcon size={22} className="text-accent" aria-hidden="true" />
            <h2 className="text-lg font-bold">修改邮箱</h2>
          </div>
          <p className="mb-5 text-xs text-muted">
            当前邮箱：{user?.email ?? '未绑定'}
          </p>
          <form onSubmit={onEmailSubmit} className="flex max-w-md flex-col gap-4" noValidate>
            <div>
              <label className={labelClass} htmlFor="new-email">新邮箱</label>
              <input
                id="new-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                placeholder="请输入新邮箱"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="email-password">当前密码</label>
              <input
                id="email-password"
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="验证当前密码"
                className={inputClass}
              />
            </div>
            {emailMsg && (
              <p className={`text-sm ${emailMsg.kind === 'ok' ? 'text-emerald-400' : 'text-accent'}`}>
                {emailMsg.text}
              </p>
            )}
            <div>
              <button type="submit" disabled={isChangingEmail} className={submitClass}>
                {isChangingEmail ? '提交中...' : '确认修改'}
              </button>
            </div>
          </form>
        </section>

        {/* 修改密码 */}
        <section className="rounded-2xl border border-line bg-surface p-5 lg:p-7">
          <div className="mb-1 flex items-center gap-2.5">
            <KeyIcon size={22} className="text-accent" aria-hidden="true" />
            <h2 className="text-lg font-bold">修改密码</h2>
          </div>
          <p className="mb-5 text-xs text-muted">修改后其它设备的登录状态会失效。</p>
          <form onSubmit={onPasswordSubmit} className="flex max-w-md flex-col gap-4" noValidate>
            <div>
              <label className={labelClass} htmlFor="current-password">当前密码</label>
              <input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="请输入当前密码"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="new-password">新密码</label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="请输入新密码"
                className={inputClass}
              />
            </div>
            {passwordMsg && (
              <p className={`text-sm ${passwordMsg.kind === 'ok' ? 'text-emerald-400' : 'text-accent'}`}>
                {passwordMsg.text}
              </p>
            )}
            <div>
              <button type="submit" disabled={isChangingPassword} className={submitClass}>
                {isChangingPassword ? '提交中...' : '确认修改'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  )
}
