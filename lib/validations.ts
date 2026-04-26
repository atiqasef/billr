import { z } from 'zod'

export const signInSchema = z.object({
  email:    z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const signUpSchema = z.object({
  name:     z.string().min(2, 'Name must be at least 2 characters').max(60),
  email:    z.string().email('Enter a valid email address'),
  password: z.string()
              .min(8,  'Password must be at least 8 characters')
              .max(72, 'Password too long'),
  confirm:  z.string(),
}).refine(d => d.password === d.confirm, {
  message: 'Passwords do not match',
  path:    ['confirm'],
})

export type SignInInput = z.infer<typeof signInSchema>
export type SignUpInput = z.infer<typeof signUpSchema>


// Add to existing lib/validations.ts

const lineItemSchema = z.object({
  id:          z.string(),
  description: z.string().min(1, 'Description required'),
  quantity:    z.string().refine(v => !isNaN(Number(v)) && Number(v) > 0, {
    message: 'Must be > 0',
  }),
  unitPrice:   z.string().refine(v => !isNaN(Number(v)) && Number(v) >= 0, {
    message: 'Must be ≥ 0',
  }),
  amount:      z.string(),
})

export const invoiceFormSchema = z.object({
  clientName:    z.string().min(1, 'Client name required').max(100),
  clientEmail:   z.string().email('Valid email required'),
  currency:      z.enum(['USD', 'EUR', 'GBP', 'BDT']),
  issueDate:     z.string().min(1, 'Issue date required'),
  dueDate:       z.string().min(1, 'Due date required'),
  lineItems:     z.array(lineItemSchema).min(1, 'At least one line item required'),
  mushakEnabled: z.boolean(),
  vatRate:       z.string(),
  notes:         z.string().max(500).optional(),
})

export type InvoiceFormSchema = z.infer<typeof invoiceFormSchema>