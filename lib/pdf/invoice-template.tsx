import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  type DocumentProps,
} from '@react-pdf/renderer'
import { hasPaymentDetails } from '@/lib/invoice-rules'
import type { PublicInvoiceData } from '@/lib/invoice-data'

type InvoicePDFProps = DocumentProps & PublicInvoiceData

// Register fonts
Font.register({
  family: 'GeistMono',
  src: 'https://fonts.gstatic.com/s/robotomono/v23/L0xuDF4xlVMF-BfR8bXMIhJHg45mwgGEFl0_3vqPQ.woff2',
})

const styles = StyleSheet.create({
  page: {
    fontFamily:      'Helvetica',
    fontSize:        10,
    paddingTop:      48,
    paddingBottom:   60,
    paddingLeft:     52,
    paddingRight:    52,
    backgroundColor: '#FAFAF9',
    color:           '#1C1917',
  },
  // Header
  header: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'flex-start',
    marginBottom:   36,
  },
  businessName: {
    fontSize:   16,
    fontFamily: 'Helvetica-Bold',
    color:      '#1C1917',
  },
  businessEmail: {
    fontSize:   9,
    color:      '#78716C',
    marginTop:  3,
  },
  invoiceMeta: {
    alignItems: 'flex-end',
  },
  invoiceLabel: {
    fontSize:   9,
    color:      '#78716C',
    letterSpacing: 1.5,
  },
  invoiceNumber: {
    fontSize:   20,
    fontFamily: 'Helvetica-Bold',
    color:      '#1C1917',
    marginTop:  2,
  },
  // Divider
  divider: {
    height:          1,
    backgroundColor: '#E7E5E4',
    marginBottom:    24,
  },
  // Bill to / dates row
  metaRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    marginBottom:   32,
  },
  metaBlock: {
    flex: 1,
  },
  metaLabel: {
    fontSize:      8,
    color:         '#A8A29E',
    letterSpacing: 1.2,
    marginBottom:  4,
  },
  metaValue: {
    fontSize:   11,
    fontFamily: 'Helvetica-Bold',
    color:      '#1C1917',
  },
  metaSubValue: {
    fontSize:  9,
    color:     '#78716C',
    marginTop: 2,
  },
  // Table
  tableHeader: {
    flexDirection:   'row',
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#F5F5F4',
    borderRadius:    4,
    marginBottom:    4,
  },
  tableRow: {
    flexDirection:   'row',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F4',
  },
  colDesc: { flex: 4, fontSize: 9, color: '#78716C', letterSpacing: 0.5 },
  colQty:  { flex: 1, fontSize: 9, color: '#78716C', textAlign: 'center', letterSpacing: 0.5 },
  colRate: { flex: 2, fontSize: 9, color: '#78716C', textAlign: 'right', letterSpacing: 0.5 },
  colAmt:  { flex: 2, fontSize: 9, color: '#78716C', textAlign: 'right', letterSpacing: 0.5 },
  colDescVal: { flex: 4, fontSize: 10, color: '#1C1917' },
  colQtyVal:  { flex: 1, fontSize: 10, color: '#1C1917', textAlign: 'center' },
  colRateVal: { flex: 2, fontSize: 10, color: '#1C1917', textAlign: 'right' },
  colAmtVal:  { flex: 2, fontSize: 10, color: '#1C1917', textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  // Totals
  totalsSection: {
    marginTop:  16,
    alignItems: 'flex-end',
  },
  totalsInner: {
    width: 220,
  },
  totalRow: {
    flexDirection:   'row',
    justifyContent:  'space-between',
    paddingVertical: 4,
  },
  totalLabel: { fontSize: 10, color: '#78716C' },
  totalValue: { fontSize: 10, color: '#1C1917' },
  grandTotalRow: {
    flexDirection:   'row',
    justifyContent:  'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#1C1917',
    borderRadius:    4,
    marginTop:       6,
  },
  grandTotalLabel: { fontSize: 11, color: '#FAFAF9', fontFamily: 'Helvetica-Bold' },
  grandTotalValue: { fontSize: 11, color: '#FAFAF9', fontFamily: 'Helvetica-Bold' },
  // Payment instructions
  paymentSection: {
    marginTop:        32,
    padding:          16,
    backgroundColor:  '#F5F5F4',
    borderRadius:     6,
    borderLeftWidth:  3,
    borderLeftColor:  '#D6D3D1',
  },
  paymentTitle: {
    fontSize:      8,
    letterSpacing: 1.2,
    color:         '#A8A29E',
    marginBottom:  10,
  },
  paymentRow: {
    flexDirection: 'row',
    marginBottom:  5,
  },
  paymentMethod: { fontSize: 9, color: '#78716C', width: 70 },
  paymentValue:  { fontSize: 9, color: '#1C1917', fontFamily: 'Helvetica-Bold' },
  // Mushak block
  mushakSection: {
    marginTop:       24,
    padding:         14,
    borderWidth:     1,
    borderColor:     '#D6D3D1',
    borderRadius:    6,
    borderStyle:     'dashed',
  },
  mushakTitle: {
    fontSize:      8,
    letterSpacing: 1.2,
    color:         '#A8A29E',
    marginBottom:  10,
  },
  mushakRow: {
    flexDirection: 'row',
    marginBottom:  4,
  },
  mushakLabel: { fontSize: 9, color: '#78716C', width: 120 },
  mushakValue: { fontSize: 9, color: '#1C1917' },
  // Notes
  notesSection: {
    marginTop: 24,
  },
  notesLabel: {
    fontSize:      8,
    letterSpacing: 1.2,
    color:         '#A8A29E',
    marginBottom:  6,
  },
  notesText: {
    fontSize: 9,
    color:    '#78716C',
    lineHeight: 1.5,
  },
  // Footer
  footer: {
    position:   'absolute',
    bottom:     24,
    left:       52,
    right:      52,
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  footerText: { fontSize: 8, color: '#D6D3D1' },
})

function fmt(amount: string, currency: string): string {
  const symbols: Record<string, string> = {
    USD: '$', EUR: '€', GBP: '£',
    BDT: 'BDT ', // the built-in PDF fonts have no ৳ glyph
  }
  return `${symbols[currency] ?? ''}${parseFloat(amount).toFixed(2)}`
}

function fmtDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export function InvoicePDF({ invoice, user, client, items }: InvoicePDFProps) {
  const currency = invoice.currency ?? 'USD'
  const isPaid   = invoice.status === 'paid'

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.businessName}>
              {user.businessName || user.name}
            </Text>
            <Text style={styles.businessEmail}>{user.email}</Text>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.invoiceLabel}>INVOICE</Text>
            <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Bill to + Dates */}
        <View style={styles.metaRow}>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>BILL TO</Text>
            <Text style={styles.metaValue}>{client.name}</Text>
            <Text style={styles.metaSubValue}>{client.email}</Text>
          </View>
          <View style={[styles.metaBlock, { alignItems: 'center' }]}>
            <Text style={styles.metaLabel}>ISSUE DATE</Text>
            <Text style={styles.metaValue}>{fmtDate(invoice.issueDate!)}</Text>
          </View>
          <View style={[styles.metaBlock, { alignItems: 'flex-end' }]}>
            <Text style={styles.metaLabel}>DUE DATE</Text>
            <Text style={styles.metaValue}>{fmtDate(invoice.dueDate)}</Text>
          </View>
        </View>

        {/* Line items table */}
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>DESCRIPTION</Text>
          <Text style={styles.colQty}>QTY</Text>
          <Text style={styles.colRate}>RATE</Text>
          <Text style={styles.colAmt}>AMOUNT</Text>
        </View>

        {items.map((item) => (
          <View key={item.id} style={styles.tableRow}>
            <Text style={styles.colDescVal}>{item.description}</Text>
            <Text style={styles.colQtyVal}>{item.quantity}</Text>
            <Text style={styles.colRateVal}>{fmt(item.unitPrice, currency)}</Text>
            <Text style={styles.colAmtVal}>{fmt(item.amount, currency)}</Text>
          </View>
        ))}

        {/* Totals */}
        <View style={styles.totalsSection}>
          <View style={styles.totalsInner}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{fmt(invoice.subtotal, currency)}</Text>
            </View>

            {invoice.mushakEnabled && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  VAT (Mushak-6.3) @ {invoice.vatRate}%
                </Text>
                <Text style={styles.totalValue}>
                  {fmt(invoice.vatAmount ?? '0.00', currency)}
                </Text>
              </View>
            )}

            <View style={styles.grandTotalRow}>
              <Text style={styles.grandTotalLabel}>{isPaid ? 'Total Paid' : 'Total Due'}</Text>
              <Text style={styles.grandTotalValue}>{fmt(invoice.total, currency)}</Text>
            </View>
          </View>
        </View>

        {/* Payment instructions */}
        {!isPaid && hasPaymentDetails(user) && (
          <View style={styles.paymentSection}>
            <Text style={styles.paymentTitle}>HOW TO PAY</Text>
            {user.payoneerEmail && (
              <View style={styles.paymentRow}>
                <Text style={styles.paymentMethod}>Payoneer</Text>
                <Text style={styles.paymentValue}>{user.payoneerEmail}</Text>
              </View>
            )}
            {user.wiseHandle && (
              <View style={styles.paymentRow}>
                <Text style={styles.paymentMethod}>Wise</Text>
                <Text style={styles.paymentValue}>{user.wiseHandle}</Text>
              </View>
            )}
            {user.bkashNumber && (
              <View style={styles.paymentRow}>
                <Text style={styles.paymentMethod}>bKash</Text>
                <Text style={styles.paymentValue}>{user.bkashNumber}</Text>
              </View>
            )}
          </View>
        )}

        {/* Mushak-6.3 compliance block */}
        {invoice.mushakEnabled && (
          <View style={styles.mushakSection}>
            <Text style={styles.mushakTitle}>MUSHAK-6.3 VAT CHALLAN</Text>
            <View style={styles.mushakRow}>
              <Text style={styles.mushakLabel}>Taxable Value</Text>
              <Text style={styles.mushakValue}>{fmt(invoice.subtotal, currency)}</Text>
            </View>
            <View style={styles.mushakRow}>
              <Text style={styles.mushakLabel}>VAT Rate</Text>
              <Text style={styles.mushakValue}>{invoice.vatRate}%</Text>
            </View>
            <View style={styles.mushakRow}>
              <Text style={styles.mushakLabel}>VAT Amount</Text>
              <Text style={styles.mushakValue}>{fmt(invoice.vatAmount ?? '0.00', currency)}</Text>
            </View>
            <View style={styles.mushakRow}>
              <Text style={styles.mushakLabel}>Issue Date</Text>
              <Text style={styles.mushakValue}>{fmtDate(invoice.issueDate!)}</Text>
            </View>
          </View>
        )}

        {/* Notes */}
        {invoice.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.notesLabel}>NOTES</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            {invoice.invoiceNumber} · {client.name}
          </Text>
          <Text style={styles.footerText}>Made with Billr</Text>
        </View>

      </Page>
    </Document>
  )
}