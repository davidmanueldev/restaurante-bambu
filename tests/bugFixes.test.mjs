import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {CartValidationError, priceCart} from '../src/libs/cartPricing.mjs';

// Load cartProductPrice directly from AppContext.js without Next/React runtime dependencies.
const appContextSource = fs.readFileSync(
  new URL('../src/components/AppContext.js', import.meta.url),
  'utf8',
);
const helperMatch = appContextSource.match(/const toAmount = [\s\S]*?\nexport function cartProductPrice[\s\S]*?\n\}/);
assert.ok(helperMatch, 'Debe existir cartProductPrice en AppContext.js');
const cartProductPrice = vm.runInNewContext(
  `${helperMatch[0].replace('export function cartProductPrice', 'function cartProductPrice')}; cartProductPrice;`,
);

test('UT-10 (BUG-BAM-QA-01): cartProductPrice suma numéricamente precios en texto y rechaza datos inválidos', () => {
  assert.strictEqual(cartProductPrice({basePrice: '20.25', size: {price: 5}}), 25.25);
  assert.strictEqual(
    cartProductPrice({basePrice: '20.25', size: {price: '5'}, extras: [{price: '2.50'}]}),
    27.75,
  );
  assert.strictEqual(cartProductPrice({isPlate: true, basePrice: '25.25'}), 25.25);
  assert.strictEqual(cartProductPrice({}), 0);

  for (const bad of [{basePrice: 'abc'}, {basePrice: ''}, {basePrice: -5}, {basePrice: Number.NaN}]) {
    assert.throws(() => cartProductPrice(bad), {name: 'TypeError', message: /Precio inválido/});
  }
});

test('UT-11 (BUG-BAM-QA-02): priceCart rechaza importes que exceden el rango entero seguro en centavos', () => {
  const categories = [{_id: 'main', type: 'main'}];
  const extremeMenu = [{_id: 'extreme', name: 'Extremo', category: 'main', basePrice: 1e15}];
  assert.throws(() => priceCart([{_id: 'extreme'}], extremeMenu, categories), CartValidationError);

  const halfSafeMenu = [{_id: 'half', name: 'Alto', category: 'main', basePrice: 6e13}];
  assert.throws(
    () => priceCart([{_id: 'half'}, {_id: 'half'}], halfSafeMenu, categories),
    CartValidationError,
  );
});
