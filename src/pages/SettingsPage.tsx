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
import i18n from '@/i18n'
import { useI18n } from '@/i18n/useI18n'

/** 后端错误码 → 友好文案（用 i18next 全局 t，支持中英） */
function messageOf(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) {
    // 与登录页共用的错误码若文案不同，用专门 key 覆盖
    const override: Record<string, string> = {
      EMAIL_TAKEN: 'errors.EMAIL_TAKEN_SETTINGS',
      RATE_LIMITED: 'errors.RATE_LIMITED_OP',
    }
    const key = override[error.code] ?? `errors.${error.code}`
    const mapped = i18n.exists(key) ? i18n.t(key) : undefined
    return mapped ?? error.message ?? fallback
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
  const { t } = useI18n()
  useDocumentMeta(t('settings.title'))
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
      setEmailMsg({ kind: 'err', text: t('auth.invalidEmail') })
      return
    }
    if (emailPassword.length < 8) {
      setEmailMsg({ kind: 'err', text: t('auth.passwordMin') })
      return
    }
    try {
      await changeEmail({ password: emailPassword, email: email.trim() })
      setEmailMsg({ kind: 'ok', text: t('settings.emailOk') })
      setEmailPassword('')
    } catch (err) {
      setEmailMsg({ kind: 'err', text: messageOf(err, t('settings.emailFail')) })
    }
  }

  const onPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)
    if (currentPassword.length < 8 || newPassword.length < 8) {
      setPasswordMsg({ kind: 'err', text: t('auth.passwordMin') })
      return
    }
    if (currentPassword === newPassword) {
      setPasswordMsg({ kind: 'err', text: t('settings.passwordDiffer') })
      return
    }
    try {
      await changePassword({ currentPassword, newPassword })
      setPasswordMsg({ kind: 'ok', text: t('settings.passwordOk') })
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      setPasswordMsg({ kind: 'err', text: messageOf(err, t('settings.passwordFail')) })
    }
  }

  if (!isAuthenticated) {
    return (
      <>
        <h1 className="mb-5 hidden text-2xl font-bold lg:block">{t('settings.title')}</h1>
        <Empty
          icon={<GearIcon size={44} weight="regular" aria-hidden="true" />}
          text={t('settings.loginEmpty')}
          actionText={t('common.goLogin')}
          actionTo={authEntryPath()}
          actionState={{ from: '/dashboard/settings' }}
        />
      </>
    )
  }

  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">{t('settings.title')}</h1>
      <div className="flex w-full flex-col gap-5">
        {/* 修改邮箱 */}
        <section className="rounded-2xl border border-line bg-surface p-5 lg:p-7">
          <div className="mb-1 flex items-center gap-2.5">
            <EnvelopeIcon size={22} className="text-accent" aria-hidden="true" />
            <h2 className="text-lg font-bold">{t('settings.emailTitle')}</h2>
          </div>
          <p className="mb-5 text-xs text-muted">
            {t('settings.currentEmail', { email: user?.email ?? t('settings.notBound') })}
          </p>
          <form onSubmit={onEmailSubmit} className="flex max-w-md flex-col gap-4" noValidate>
            <div>
              <label className={labelClass} htmlFor="new-email">{t('settings.newEmail')}</label>
              <input
                id="new-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                placeholder={t('settings.newEmailPlaceholder')}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="email-password">{t('settings.currentPassword')}</label>
              <input
                id="email-password"
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                autoComplete="current-password"
                placeholder={t('settings.verifyPassword')}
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
                {isChangingEmail ? t('common.submitting') : t('common.confirm')}
              </button>
            </div>
          </form>
        </section>

        {/* 修改密码 */}
        <section className="rounded-2xl border border-line bg-surface p-5 lg:p-7">
          <div className="mb-1 flex items-center gap-2.5">
            <KeyIcon size={22} className="text-accent" aria-hidden="true" />
            <h2 className="text-lg font-bold">{t('settings.passwordTitle')}</h2>
          </div>
          <p className="mb-5 text-xs text-muted">{t('settings.passwordHint')}</p>
          <form onSubmit={onPasswordSubmit} className="flex max-w-md flex-col gap-4" noValidate>
            <div>
              <label className={labelClass} htmlFor="current-password">{t('settings.currentPassword')}</label>
              <input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder={t('settings.currentPasswordPlaceholder')}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="new-password">{t('settings.newPassword')}</label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder={t('settings.newPasswordPlaceholder')}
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
                {isChangingPassword ? t('common.submitting') : t('common.confirm')}
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  )
}
