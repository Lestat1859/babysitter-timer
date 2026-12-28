import { afterEach, expect, it, vi } from 'vitest';
import { isUserInAuthWhiteList } from './auth';

vi.mock('../services/AuthorizedUsersService', () => ({}));

afterEach(() => vi.unstubAllEnvs());

it('accepts only exact email addresses on the configured list', () => {
    vi.stubEnv('REACT_APP_ACCESS_WHITELIST', 'one@example.org;two@example.org');
    expect(isUserInAuthWhiteList('two@example.org')).toBe(true);
    expect(isUserInAuthWhiteList('other@example.org')).toBe(false);
});

it('rejects empty addresses when the list is missing', () => {
    vi.stubEnv('REACT_APP_ACCESS_WHITELIST', undefined);
    expect(isUserInAuthWhiteList('')).toBe(false);
    expect(isUserInAuthWhiteList('one@example.org')).toBe(false);
});
