import a from 'node:assert/strict';
export { it, test, describe } from 'node:test';
export const expect=x=>({
 toBe:y=>a.ok(Object.is(x,y)), not:{toBe:y=>a.ok(!Object.is(x,y))},
 toEqual:y=>a.deepStrictEqual(x,y),
 toBeCloseTo:(y,d=2)=>a.ok(Math.abs(x-y)<0.5*10**-d),
 toBeGreaterThan:y=>a.ok(x>y),
 toBeLessThan:y=>a.ok(x<y),
 toBeLessThanOrEqual:y=>a.ok(x<=y),
 toBeUndefined:()=>a.equal(x,undefined),
 toHaveLength:y=>a.equal(x.length,y)
});
