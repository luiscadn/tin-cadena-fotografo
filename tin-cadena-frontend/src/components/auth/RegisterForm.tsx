// src/components/auth/RegisterForm.tsx

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { AuthLayout, Field, FormError, SubmitButton, SwitchLink } from './AuthLayout'
import axios from 'axios'
import api from '@services/api'
import { ENDPOINTS } from '@utils/constants'
import type { RegisterPayload } from '@services/auth.service'

export const RegisterForm = () => {
  const navigate = useNavigate()
  const { t } = useI18n()
  const [formData, setFormData] = useState<RegisterPayload>({
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const payload = {
        ...formData,
        name: `${formData.firstName} ${formData.lastName}`.trim(),
      }
      await api.post(ENDPOINTS.AUTH.REGISTER, payload)
      navigate('/login')
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const serverMessage =
          err.response?.data?.message || err.response?.data?.error
        setError(
          typeof serverMessage === 'string'
            ? serverMessage
            : t('auth.errors.register'),
        )
      } else if (err instanceof Error) {
        setError(err.message)
      } else {
        setError(t('auth.errors.generic'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout slug="danza-de-fuego" title={t('auth.register.title')} lead={t('auth.register.lead')} metaTitle={t('meta.registerTitle')}>
      {error && <FormError>{error}</FormError>}
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-6">
          <Field id="firstName" label={t('auth.firstName')} type="text" placeholder={t('auth.register.firstNamePh')} autoComplete="given-name" value={formData.firstName} onChange={handleChange} required disabled={loading} />
          <Field id="lastName" label={t('auth.lastName')} type="text" placeholder={t('auth.register.lastNamePh')} autoComplete="family-name" value={formData.lastName} onChange={handleChange} required disabled={loading} />
        </div>
        <Field id="username" label={t('auth.username')} type="text" placeholder={t('auth.register.usernamePh')} autoComplete="username" value={formData.username} onChange={handleChange} required disabled={loading} />
        <Field id="email" label={t('auth.email')} type="email" placeholder={t('auth.register.emailPh')} autoComplete="email" value={formData.email} onChange={handleChange} required disabled={loading} />
        <Field id="password" label={t('auth.password')} reveal placeholder={t('auth.register.passwordPh')} autoComplete="new-password" value={formData.password} onChange={handleChange} required disabled={loading} />
        <SubmitButton loading={loading} label={t('auth.register.submit')} loadingLabel={t('auth.register.loading')} />
      </form>
      <SwitchLink text={t('auth.register.switch')} to="/login" label={t('auth.register.switchLink')} />
    </AuthLayout>
  )
}

export default RegisterForm