import {test} from 'node:test';import assert from 'node:assert/strict';import {deal} from './phase-1.mjs';import {pledge,total} from './phase-2.mjs';const a='0x'+'a'.repeat(40);
test('300 allowed against 100 goal',()=>assert.equal(total(pledge(deal('100'),a,'300')),300n));
