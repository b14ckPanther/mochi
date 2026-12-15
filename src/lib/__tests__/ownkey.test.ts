import { describe, expect, it } from 'vitest';
import { KEY_HEADER, looksLikeKey, ownKeyFrom, ownModel } from '../ownkey';

describe('own key', () => {
  it('accepts the shape of a Claude key and nothing else', () => {
    expect(looksLikeKey('sk-ant-api03-' + 'a'.repeat(40))).toBe(true);
    expect(looksLikeKey('sk-proj-' + 'a'.repeat(40))).toBe(false);
    expect(looksLikeKey('sk-ant-short')).toBe(false);
    expect(looksLikeKey('sk-ant-' + 'a'.repeat(30) + ' extra')).toBe(false);
    expect(looksLikeKey(null)).toBe(false);
  });
  it('reads the key from its header only when it looks right', () => {
    expect(ownKeyFrom(new Headers({ [KEY_HEADER]: 'sk-ant-' + 'b'.repeat(30) }))).toBe('sk-ant-' + 'b'.repeat(30));
    expect(ownKeyFrom(new Headers({ [KEY_HEADER]: 'nope' }))).toBeNull();
    expect(ownKeyFrom(new Headers())).toBeNull();
  });
  it('lets a key owner pick any of the models, and nothing else', () => {
    expect(ownModel('claude-haiku-5-5')).toBe('claude-haiku-5-5');
    expect(ownModel('gpt-4')).toBe('claude-opus-5-5');
    expect(ownModel(undefined)).toBe('claude-opus-5-5');
  });
});
