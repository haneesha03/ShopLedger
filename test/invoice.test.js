'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Matches the persisted route's item shape; gstRate is unset, as in routes/orders.js.
const orders = [
  {
    name: 'INVOICE MATCHES CHECKOUT: #1001 mixed 5% and 12% slabs without coupon',
    order: { id: 1001, coupon: '', items: [
      { name: 'Rice', sku: 'GRN-001', price: 640, qty: 1, hsn: '1006', gstRate: undefined },
      { name: 'Ghee', sku: 'DAI-001', price: 250, qty: 1, hsn: '0405', gstRate: undefined }
    ] },
    invoice: { subtotal: 890, discount: 0, tax: 62, cgst: 31, sgst: 31, total: 952, rates: [5, 12] },
    checkout: { subtotal: 890, discount: 0, tax: 62, total: 952, rates: [5, 12] }
  },
  {
    name: 'INVOICE MATCHES CHECKOUT: #1002 SAVE10 applies to subtotal before tax',
    order: { id: 1002, coupon: 'SAVE10', items: [
      { name: 'Coffee', sku: 'BEV-001', price: 1000, qty: 1, hsn: '0901', gstRate: undefined }
    ] },
    invoice: { subtotal: 1000, discount: 100, tax: 162, cgst: 81, sgst: 81, total: 1062, rates: [18] },
    checkout: { subtotal: 1000, discount: 100, tax: 162, total: 1062, rates: [18] }
  },
  {
    name: 'INVOICE MATCHES CHECKOUT: #1004 SAVE10 applies the ₹150 cap on ₹2,240',
    order: { id: 1004, coupon: 'SAVE10', items: [
      { name: 'Groundnut oil', sku: 'OIL-002', price: 1120, qty: 1, hsn: '1508', gstRate: undefined },
      { name: 'Coffee', sku: 'BEV-001', price: 1120, qty: 1, hsn: '0901', gstRate: undefined }
    ] },
    invoice: { subtotal: 2240, discount: 150, tax: 240.35, cgst: 120.18, sgst: 120.17, total: 2330.35, rates: [5, 18] },
    checkout: { subtotal: 2240, discount: 150, tax: 240.35, total: 2330.35, rates: [5, 18] }
  },
  {
    name: 'INVOICE MATCHES CHECKOUT: #1008 all 18% slabs without coupon',
    order: { id: 1008, coupon: '', items: [
      { name: 'Coffee', sku: 'BEV-001', price: 1000, qty: 1, hsn: '0901', gstRate: undefined }
    ] },
    invoice: { subtotal: 1000, discount: 0, tax: 180, cgst: 90, sgst: 90, total: 1180, rates: [18] },
    checkout: { subtotal: 1000, discount: 0, tax: 180, total: 1180, rates: [18] }
  }
];

for (const scenario of orders) {
  test(scenario.name, () => {
    const actualInvoice = invoice.computeInvoiceFigures(scenario.order);
    const checkout = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      cgst: actualInvoice.cgst,
      sgst: actualInvoice.sgst,
      total: actualInvoice.total,
      rates: actualInvoice.rows.map(row => row.gstPercent)
    }, scenario.invoice);
    assert.deepEqual({
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      total: checkout.total,
      rates: checkout.lines.map(line => line.gstPercent)
    }, scenario.checkout);
  });
}
test('INVOICE MATCHES CHECKOUT: HSN slabs and capped pre-tax coupon discount', () => {
  for (const scenario of orders) {
    const actualInvoice = invoice.computeInvoiceFigures(scenario.order);
    const checkout = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      cgst: actualInvoice.cgst,
      sgst: actualInvoice.sgst,
      total: actualInvoice.total,
      rates: actualInvoice.rows.map(row => row.gstPercent),
      lineTaxes: actualInvoice.rows.map(row => row.lineTax)
    }, {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total,
      rates: checkout.lines.map(line => line.gstPercent),
      lineTaxes: checkout.lines.map(line => line.tax)
    }, `order #${scenario.order.id}`);
  }
});

