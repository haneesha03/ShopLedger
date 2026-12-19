'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return { orders: [
    { id: 1001, date: '15/03/2022' },
    { id: 1002, date: '30/01/2022' },
    { id: 1003, date: '28/12/2021' }
  ] };
}

function meeraDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 232.01,
      totalBilled: 2200,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('ORDERS: mixed DD/MM/YYYY dates are sorted newest first', () => {
  assert.deepEqual(orders.list(orderDb(), {}).map(order => order.id), [1001, 1002, 1003]);
});

test('ORDERS: YYYY-MM-DD date-picker filters select the inclusive chronological range', () => {
  const result = orders.list(orderDb(), { from: '2022-03-01', to: '2022-03-31' });
  assert.deepEqual(result.map(order => order.id), [1001]);
});

test('DATES: normalizeDateKey returns canonical YYYY-MM-DD keys', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('LEDGER: numeric settlement amount 500 reduces Meera balance to ₹732.01', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 7, 500, 'upi', '');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('LEDGER: string settlement amount is converted before arithmetic', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 7, '500', 'upi', '');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('LEDGER: zero and negative settlement amounts are rejected', () => {
  for (const amount of [0, -25]) {
    const db = meeraDb();
    const result = ledger.recordSettlement(db, 7, amount, 'cash', '');
    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
  }
});

test('LEDGER: non-numeric settlement amount is rejected', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 7, 'not-a-number', 'cash', '');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});
test('ORDERS AND LEDGER: chronological dates and validated numeric settlements', () => {
  const db = orderDb();
  assert.deepEqual(orders.list(db, {}).map(order => order.id), [1001, 1002, 1003]);
  assert.deepEqual(
    orders.list(db, { from: '2022-03-01', to: '2022-03-31' }).map(order => order.id),
    [1001]
  );
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');

  const settlementDb = meeraDb();
  const settled = ledger.recordSettlement(settlementDb, 7, '500', 'upi', '');
  assert.equal(settled.ok, true);
  assert.equal(settled.customer.totalSettled, 1700);
  assert.equal(settled.customer.balance, 732.01);
  assert.equal(settled.settlement.amount, 500);

  for (const amount of [0, -25, 'not-a-number']) {
    const invalidDb = meeraDb();
    const result = ledger.recordSettlement(invalidDb, 7, amount, 'cash', '');
    assert.equal(result.ok, false, `amount ${String(amount)} should be rejected`);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
  }
});


