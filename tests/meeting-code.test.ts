import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMeetingCode } from '../src/lib/meeting-code.ts';
const code = 'a'.repeat(32);
test('accepts canonical codes and trims whitespace', () => {
    assert.equal(parseMeetingCode(`  ${code} `), code);
});
test('extracts a code from a full meeting URL without navigating off-site', () => {
    assert.equal(parseMeetingCode(`https://meet.example.test/m/${code}?invite=yes`), code);
});
test('accepts 7-character codes from the unambiguous alphabet', () => {
    assert.equal(parseMeetingCode(' k7m2xpq '), 'k7m2xpq');
    assert.equal(parseMeetingCode('https://meet.example.test/m/k7m2xpq'), 'k7m2xpq');
    for (const input of ['k7m2xp', 'k7m2xpqr', 'K7M2XPQ', 'k7m2xp0', 'k7m2xpl', 'k7m2xpo', 'k7m2xp1', 'k7m2xpi', 'k7m-xpq']) {
        assert.equal(parseMeetingCode(input), null, input);
    }
});
test('rejects malformed, short, and potentially executable input', () => {
    for (const input of ['', 'abc', 'A'.repeat(32), 'a'.repeat(33), 'g'.repeat(32), 'javascript:alert(1)', 'https://', '../login']) {
        assert.equal(parseMeetingCode(input), null);
    }
});
