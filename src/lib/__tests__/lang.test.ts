import { describe, expect, it } from 'vitest';
import { fnName, jsName, jsStub } from '../lang';

describe('languages', () => {
  it('names functions the JavaScript way', () => {
    expect(jsName('count_shipment_pairs')).toBe('countShipmentPairs');
    expect(jsName('total')).toBe('total');
    expect(jsName('top_k2_items')).toBe('topK2Items');
  });
  it('turns a Python stub into a JavaScript one with the same parameters', () => {
    expect(jsStub('def count_shipment_pairs(weights, m):\n    pass\n')).toBe('function countShipmentPairs(weights, m) {\n  \n}\n');
    expect(jsStub('def max_units(boxes, truck_size):\n    pass\n')).toBe('function maxUnits(boxes, truckSize) {\n  \n}\n');
    expect(jsStub('def f(a: list[int], k=3):\n    pass')).toBe('function f(a, k) {\n  \n}\n');
  });
  it('keeps Python names in Python', () => {
    expect(fnName('top_products', 'python')).toBe('top_products');
    expect(fnName('top_products', 'javascript')).toBe('topProducts');
  });
});
