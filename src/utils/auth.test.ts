import { expect, it, vi } from 'vitest';
import { hasPermission } from './auth';

vi.mock('../services/AuthorizedUsersService', () => ({}));

it('reserves administration for administrators', () => {
    expect(hasPermission('user', 'admin')).toBe(false);
    expect(hasPermission('admin', 'admin')).toBe(true);
});
