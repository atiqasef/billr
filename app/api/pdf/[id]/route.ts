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
    return Response.json({ error: 'Invoice not found' }, { status: 404 })
  }

  try {
    const element = React.createElement(InvoicePDF, data)
    const buffer  = await renderToBuffer(element)

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type':        'application/pdf',
        'Content-Disposition': `attachment; filename="${data.invoice.invoiceNumber}.pdf"`,
        'Cache-Control':       'no-store',
      },
    })
  } catch (err) {
    console.error('[pdf] render failed', {
      invoiceId: id,
      message:   err instanceof Error ? err.message : 'Unknown error',
    })
    return Response.json(
      { error: 'PDF_GENERATION_FAILED', message: 'Could not generate PDF.' },
      { status: 500 },
    )
  }
}
