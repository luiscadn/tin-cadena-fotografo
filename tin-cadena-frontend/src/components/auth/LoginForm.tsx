// src/components/auth/LoginForm.tsx

import {
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { AuthLayout, Field, FormError, SubmitButton, SwitchLink } from './AuthLayout'
import { useAuth } from '../../hooks'
import type { LoginPayload } from '../../services/auth.service'

export const LoginForm = () => {
  const navigate = useNavigate()
  const { login, loading, error } = useAuth()
  const { t } = useI18n()

  const [formData, setFormData] = useState<LoginPayload>({
    username: '',
    password: '',
  })

  const handleChange = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const { name, value } = event.target

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }))
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    try {
      await login(formData)
      navigate('/dashboard')
    } catch (loginError) {
      console.error('Error al iniciar sesión:', loginError)
    }
  }

  return (
    <AuthLayout slug="luna-roja-sobre-brickell" title={t('auth.login.title')} lead={t('auth.login.lead')} metaTitle={t('meta.loginTitle')}>
      {error && <FormError>{t('auth.errors.login')}</FormError>}
      <form onSubmit={handleSubmit} className="space-y-8" noValidate={false}>
        <Field id="username" label={t('auth.username')} type="text" placeholder={t('auth.login.usernamePh')} autoComplete="username" value={formData.username} onChange={handleChange} required disabled={loading} />
        <Field id="password" label={t('auth.password')} reveal placeholder={t('auth.login.passwordPh')} autoComplete="current-password" value={formData.password} onChange={handleChange} required disabled={loading} />
        <SubmitButton loading={loading} label={t('auth.login.submit')} loadingLabel={t('auth.login.loading')} />
      </form>
      <SwitchLink text={t('auth.login.switch')} to="/register" label={t('auth.login.switchLink')} />
    </AuthLayout>
  )
}

export default LoginForm