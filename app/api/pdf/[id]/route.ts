import { NextRequest } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { getPublicInvoiceData } from '@/lib/invoice-data'
import { InvoicePDF } from '@/lib/pdf/invoice-template'
import React from 'react'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const data = await getPublicInvoiceData(id)

  if (!data) {
    return new Response('Invoice not found', { status: 404 })
  }

  const element = React.createElement(InvoicePDF, {
    invoice:  data.invoice,
    user:     data.user,
    client:   data.client,
    items:    data.items,
  })

  const buffer = await renderToBuffer(element)

  return new Response(buffer, {
    headers: {
      'Content-Type':        'application/pdf',
      'Content-Disposition': `attachment; filename="${data.invoice.invoiceNumber}.pdf"`,
      'Cache-Control':       'no-store',
    },
  })
}