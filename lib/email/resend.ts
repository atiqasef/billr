import { Resend } from 'resend'

export const resend = new Resend(process.env.RESEND_API_KEY)

export const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev'

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim())
}

type ResendLikeError = {
  name?: string
  message?: string
  statusCode?: number | null
}

/** Map a Resend API error to a short, safe UI message. */
export function mapResendSendError(error: ResendLikeError): string {
  const name = (error.name ?? '').toLowerCase()
  const message = error.message ?? ''
  const lower = message.toLowerCase()

  if (
    name === 'missing_api_key' ||
    name === 'invalid_api_key' ||
    lower.includes('missing api key') ||
    lower.includes('api key is invalid')
  ) {
    return "Email isn't configured"
  }

  // Resend free/test accounts can only mail the account owner
  if (
    lower.includes('only send testing emails') ||
    lower.includes('you can only send testing') ||
    lower.includes('testing emails to your own') ||
    (lower.includes('test') && lower.includes('own email'))
  ) {
    return 'Email sending is turned off in this demo. You can still copy the invoice link or download the PDF.'
  }

  if (
    name === 'validation_error' ||
    lower.includes('invalid `to`') ||
    lower.includes('invalid to') ||
    lower.includes('invalid recipient') ||
    lower.includes('invalid email')
  ) {
    return 'Invalid recipient email'
  }

  return "Couldn't send, try again"
}
