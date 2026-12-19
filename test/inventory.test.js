'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'TEST-007', name: 'Test item', stock, reserved };
}

// Match line items assembled by routes/orders.js.
function orderLine(qty) {
  return { id: 7, sku: 'TEST-007', name: 'Test item', hsn: '1006', price: 10, qty };
}

test('INVENTORY: inventory.check allows selling exactly one remaining sellable unit', () => {
  const products = [product(1, 0)];
  assert.equal(inventory.getSellableStock(products[0]), 1);
  const result = inventory.check(products, [orderLine(1)]);
  assert.equal(result.ok, true);
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantity above available stock and accepts zero', () => {
  const products = [product(1, 0)];
  assert.equal(inventory.check(products, [orderLine(2)]).ok, false);
  assert.deepEqual(inventory.check(products, [orderLine(0)]), { ok: true });
});

test('INVENTORY: stock 4 reserved 3 allows sale of the one sellable unit', () => {
  const item = product(4, 3);
  assert.equal(inventory.getSellableStock(item), 1);
  const result = inventory.check([item], [orderLine(1)]);
  assert.equal(result.ok, true);
});

test('INVENTORY: cancelling a pending order restores stock exactly once', () => {
  const item = product(5, 2);
  const order = {
    id: 77,
    status: 'pending',
    paymentMode: 'cash',
    items: [orderLine(1)],
    total: 10
  };
  const db = { products: [item], orders: [order] };

  const before = { stock: item.stock, reserved: item.reserved };
  inventory.reserve(db.products, order.items);
  const afterReserve = { stock: item.stock, reserved: item.reserved };
  const result = orders.cancel(db, order.id, 'Test cancellation');
  const afterCancel = { stock: item.stock, reserved: item.reserved };

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 4, reserved: 2 });
  assert.equal(result.ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, afterCancel);
});
test('INVENTORY CORRECT BEHAVIOUR: exactly the remaining sellable quantity is allowed, excess is rejected', () => {
  const products = [product(1, 0)];
  assert.equal(inventory.check(products, [orderLine(1)]).ok, true);
  assert.equal(inventory.check(products, [orderLine(2)]).ok, false);

  const reservedProduct = product(4, 3);
  assert.equal(inventory.check([reservedProduct], [orderLine(1)]).ok, true);
  assert.equal(inventory.check([reservedProduct], [orderLine(2)]).ok, false);
});

test('INVENTORY CORRECT BEHAVIOUR: cancelling restores sold stock exactly once', () => {
  const item = product(5, 2);
  const order = {
    id: 78,
    status: 'pending',
    paymentMode: 'cash',
    items: [orderLine(2)],
    total: 20
  };
  const db = { products: [item], orders: [order] };

  const before = { stock: item.stock, reserved: item.reserved };
  inventory.reserve(db.products, order.items);
  const afterReserve = { stock: item.stock, reserved: item.reserved };
  const cancelled = orders.cancel(db, order.id, 'Test cancellation');
  const afterCancel = { stock: item.stock, reserved: item.reserved };
  const repeatedCancel = orders.cancel(db, order.id, 'Repeated cancellation');
  const afterRepeatedCancel = { stock: item.stock, reserved: item.reserved };

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 2 });
  assert.equal(cancelled.ok, true);
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
  assert.equal(repeatedCancel.ok, false);
  assert.deepEqual(afterRepeatedCancel, { stock: 5, reserved: 2 });
});



