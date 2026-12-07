import test from 'node:test';
import assert from 'node:assert/strict';
import {collectDiagnosticQuestions} from './diagnostic.js';

const domains = ['a', 'b', 'c', 'd'];
const question = (id, difficulty) => ({id, difficulty});

test('takes three sampled domains and orders them easiest first', async () => {
    const calls = [];
    const bank = {a: question('a', '3'), b: question('b', '1'), c: question('c', '2')};
    const result = await collectDiagnosticQuestions(domains, 3, async (domain) => {
        calls.push(domain);
        return bank[domain];
    });
    assert.deepEqual(calls, ['a', 'b', 'c']);
    assert.deepEqual(result.map(({id}) => id), ['b', 'c', 'a']);
});

test('uses the spare domain when one chosen domain is empty', async () => {
    const result = await collectDiagnosticQuestions(domains, 3, async (domain) =>
        domain === 'b' ? null : question(domain, 1)
    );
    assert.deepEqual(result.map(({id}) => id), ['a', 'c', 'd']);
});

test('does not start a shortened diagnostic when the bank is too sparse', async () => {
    const result = await collectDiagnosticQuestions(domains, 3, async (domain) =>
        ['a', 'd'].includes(domain) ? question(domain, 1) : null
    );
    assert.deepEqual(result, []);
});

test('a failed request is not silently replaced with a spare domain', async () => {
    const calls = [];
    await assert.rejects(collectDiagnosticQuestions(domains, 3, async (domain) => {
        calls.push(domain);
        if (domain === 'b') throw new Error('Offline');
        return question(domain, 1);
    }), /Offline/);
    assert.deepEqual(calls, ['a', 'b', 'c']);
});
