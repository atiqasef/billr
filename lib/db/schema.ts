import {
  pgTable,
  text,
  timestamp,
  numeric,
  boolean,
  integer,
  pgEnum,
  index,
} from 'drizzle-orm/pg-core'

export const invoiceStatusEnum = pgEnum('invoice_status', [
  'draft',
  'sent',
  'paid',
  'overdue',
])

export const currencyEnum = pgEnum('currency', [
  'USD',
  'EUR',
  'GBP',
  'BDT',
])

export const users = pgTable('users', {
  id:            text('id').primaryKey(),
  email:         text('email').notNull().unique(),
  name:          text('name').notNull(),
  businessName:  text('business_name'),
  address:       text('address'),
  taxBin:        text('tax_bin'),
  payoneerEmail: text('payoneer_email'),
  wiseHandle:    text('wise_handle'),
  bkashNumber:   text('bkash_number'),
  mushakEnabled: boolean('mushak_enabled').default(true),
  vatRate:       numeric('vat_rate', { precision: 5, scale: 2 }).default('15.00'),
  plan: text('plan').default('free'),  // 'free' | 'pro'
  createdAt:     timestamp('created_at').defaultNow(),
})

export const clients = pgTable('clients', {
  id:        text('id').primaryKey(),
  userId:    text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name:      text('name').notNull(),
  email:     text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => [
  index('clients_user_id_idx').on(table.userId),
])

export const invoices = pgTable('invoices', {
  id:            text('id').primaryKey(),
  userId:        text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  clientId:      text('client_id').notNull().references(() => clients.id),
  invoiceNumber: text('invoice_number').notNull(),
  status:        invoiceStatusEnum('status').default('draft'),
  currency:      currencyEnum('currency').default('USD'),
  issueDate:     timestamp('issue_date').defaultNow(),
  dueDate:       timestamp('due_date').notNull(),
  subtotal:      numeric('subtotal', { precision: 12, scale: 2 }).notNull(),
  vatRate:       numeric('vat_rate', { precision: 5, scale: 2 }).default('0.00'),
  vatAmount:     numeric('vat_amount', { precision: 12, scale: 2 }).default('0.00'),
  total:         numeric('total', { precision: 12, scale: 2 }).notNull(),
  mushakEnabled: boolean('mushak_enabled').default(false),
  notes:         text('notes'),
  aiGenerated:   boolean('ai_generated').default(false),
  aiRawPrompt:   text('ai_raw_prompt'),
  paidAt:        timestamp('paid_at'),
  createdAt:     timestamp('created_at').defaultNow(),
  updatedAt:     timestamp('updated_at').defaultNow(),
}, (table) => [
  index('invoices_user_id_idx').on(table.userId),
  index('invoices_user_id_status_idx').on(table.userId, table.status),
  index('invoices_user_id_created_at_idx').on(table.userId, table.createdAt),
])

export const lineItems = pgTable('line_items', {
  id:          text('id').primaryKey(),
  invoiceId:   text('invoice_id').notNull().references(() => invoices.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  quantity:    numeric('quantity', { precision: 8, scale: 2 }).default('1'),
  unitPrice:   numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
  amount:      numeric('amount', { precision: 12, scale: 2 }).notNull(),
  sortOrder:   integer('sort_order').default(0),
}, (table) => [
  index('line_items_invoice_id_idx').on(table.invoiceId),
])

// ── Better Auth tables (auto-required) ─────────────────────────

export const authUsers = pgTable('auth_users', {
  id:            text('id').primaryKey(),
  name:          text('name').notNull(),
  email:         text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image:         text('image'),
  createdAt:     timestamp('created_at').notNull().defaultNow(),
  updatedAt:     timestamp('updated_at').notNull().defaultNow(),
})

export const sessions = pgTable('sessions', {
  id:        text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token:     text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId:    text('user_id').notNull()
               .references(() => authUsers.id, { onDelete: 'cascade' }),
})

export const accounts = pgTable('accounts', {
  id:                   text('id').primaryKey(),
  accountId:            text('account_id').notNull(),
  providerId:           text('provider_id').notNull(),
  userId:               text('user_id').notNull()
                          .references(() => authUsers.id, { onDelete: 'cascade' }),
  accessToken:          text('access_token'),
  refreshToken:         text('refresh_token'),
  idToken:              text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt:timestamp('refresh_token_expires_at'),
  scope:                text('scope'),
  password:             text('password'),
  createdAt:            timestamp('created_at').notNull().defaultNow(),
  updatedAt:            timestamp('updated_at').notNull().defaultNow(),
})

export const verifications = pgTable('verifications', {
  id:         text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value:      text('value').notNull(),
  expiresAt:  timestamp('expires_at').notNull(),
  createdAt:  timestamp('created_at').defaultNow(),
  updatedAt:  timestamp('updated_at').defaultNow(),
})

import { relations } from 'drizzle-orm'

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  client:    one(clients,   { fields: [invoices.clientId], references: [clients.id] }),
  user:      one(users,     { fields: [invoices.userId],   references: [users.id] }),
  lineItems: many(lineItems),
}))

export const clientsRelations = relations(clients, ({ one, many }) => ({
  user:     one(users,    { fields: [clients.userId], references: [users.id] }),
  invoices: many(invoices),
}))

export const lineItemsRelations = relations(lineItems, ({ one }) => ({
  invoice: one(invoices, { fields: [lineItems.invoiceId], references: [invoices.id] }),
}))