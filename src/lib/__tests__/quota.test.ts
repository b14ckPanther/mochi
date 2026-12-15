import { describe, expect, it } from 'vitest';
import { clientIp, dayKey, FREE_MODEL, guestKey, isOwner, limitFor, makeTurnPass, modelFor, readTurnPass, TURN_MS } from '../quota';

const SECRET = 'test-secret';

describe('limits per plan', () => {
  it('gives guests 3, accounts 15 and owners no cap', () => {
    expect(limitFor('guest')).toBe(3);
    expect(limitFor('account')).toBe(15);
    expect(limitFor('owner')).toBeNull();
  });
  it('keeps guests and accounts on Haiku whatever they ask for', () => {
    expect(modelFor('guest', 'claude-opus-5-5')).toBe(FREE_MODEL);
    expect(modelFor('account', 'claude-sonnet-5-5')).toBe(FREE_MODEL);
  });
  it('lets owners pick, and ignores unknown models', () => {
    expect(modelFor('owner', 'claude-sonnet-5-5')).toBe('claude-sonnet-5-5');
    expect(modelFor('owner', 'gpt-9')).toBe('claude-opus-5-5');
  });
  it('matches owner emails case-insensitively from a comma list', () => {
    expect(isOwner('Me@Example.com', 'a@b.c, me@example.com')).toBe(true);
    expect(isOwner('you@example.com', 'me@example.com')).toBe(false);
    expect(isOwner('me@example.com', undefined)).toBe(false);
    expect(isOwner(null, 'me@example.com')).toBe(false);
  });
});

describe('days and guests', () => {
  it('buckets by UTC day', () => {
    expect(dayKey(new Date('2026-12-15T23:59:59Z'))).toBe('2026-12-15');
    expect(dayKey(new Date('2026-12-16T00:00:00Z'))).toBe('2026-12-16');
  });
  it('hashes the address instead of storing it', () => {
    const k = guestKey('203.0.113.9', SECRET);
    expect(k.startsWith('g:')).toBe(true);
    expect(k).not.toContain('203');
    expect(guestKey('203.0.113.9', SECRET)).toBe(k);
    expect(guestKey('203.0.113.10', SECRET)).not.toBe(k);
    expect(guestKey('203.0.113.9', 'other-salt')).not.toBe(k);
  });
  it('takes the visitor from the first forwarded address', () => {
    expect(clientIp('203.0.113.9, 10.0.0.1', null)).toBe('203.0.113.9');
    expect(clientIp(null, '198.51.100.4')).toBe('198.51.100.4');
    expect(clientIp(null, null)).toBe('unknown');
  });
});

describe('turn passes', () => {
  it('accepts its own pass for the same learner', () => {
    const { pass, id } = makeTurnPass('u:1', SECRET, 1_000);
    expect(readTurnPass(pass, 'u:1', SECRET, 2_000)).toBe(id);
  });
  it('rejects a pass shown by someone else', () => {
    const { pass } = makeTurnPass('u:1', SECRET, 1_000);
    expect(readTurnPass(pass, 'u:2', SECRET, 2_000)).toBeNull();
  });
  it('rejects an expired pass', () => {
    const { pass } = makeTurnPass('u:1', SECRET, 1_000);
    expect(readTurnPass(pass, 'u:1', SECRET, 1_000 + TURN_MS + 1)).toBeNull();
  });
  it('rejects a pass with a changed expiry or a wrong secret', () => {
    const { pass } = makeTurnPass('u:1', SECRET, 1_000);
    const [id, , sig] = pass.split('.');
    expect(readTurnPass(`${id}.99999999999999.${sig}`, 'u:1', SECRET, 2_000)).toBeNull();
    expect(readTurnPass(pass, 'u:1', 'wrong', 2_000)).toBeNull();
  });
  it('rejects junk', () => {
    expect(readTurnPass(undefined, 'u:1', SECRET)).toBeNull();
    expect(readTurnPass('a.b', 'u:1', SECRET)).toBeNull();
    expect(readTurnPass('a.notanumber.c', 'u:1', SECRET)).toBeNull();
  });
});

