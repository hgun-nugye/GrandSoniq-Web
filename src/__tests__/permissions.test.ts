import { describe, expect, it } from 'vitest';
import {
  accessSummary,
  allowedPagesForRole,
  checkPerm,
  NAVIGATION,
  ROLE_KEYS,
} from '@/auth/permissions';

describe('permissions & RBAC matrix', () => {
  it('defines all 9 roles with valid navigation menus', () => {
    expect(ROLE_KEYS).toEqual([
      'guest',
      'free',
      'premium',
      'artist',
      'publisher',
      'editor',
      'admin',
      'expired',
      'locked',
    ]);
    for (const role of ROLE_KEYS) {
      expect(NAVIGATION[role].length).toBeGreaterThan(0);
      expect(allowedPagesForRole(role)).toContain('top');
    }
  });

  it('enforces tier computation and lock status in accessSummary', () => {
    expect(accessSummary('guest').effectiveTier).toBe('free');
    expect(accessSummary('free').effectiveTier).toBe('free');
    expect(accessSummary('premium').effectiveTier).toBe('premium');
    expect(accessSummary('expired').effectiveTier).toBe('free');
    expect(accessSummary('expired').isExpired).toBe(true);
    expect(accessSummary('locked').isLocked).toBe(true);
    expect(accessSummary('artist').effectiveTier).toBe('premium');
    expect(accessSummary('admin').isAdminOnly).toBe(true);
  });

  it('denies all actions for locked accounts', () => {
    const perms = ['BROWSE_CATALOG', 'STREAM_FULL_TRACK', 'MANAGE_PERSONAL_LIBRARY', 'ADMIN_USERS'];
    for (const perm of perms) {
      const res = checkPerm(perm, 'locked');
      expect(res.ok).toBe(false);
      expect(res.reason).toBe('ACCOUNT_LOCKED');
    }
  });

  it('gates role-specific operations properly', () => {
    expect(checkPerm('STREAM_PREVIEW_30S', 'guest').ok).toBe(true);
    expect(checkPerm('STREAM_FULL_TRACK', 'guest').ok).toBe(false);
    expect(checkPerm('CREATE_LIVE_JAM', 'free').ok).toBe(false);
    expect(checkPerm('CREATE_LIVE_JAM', 'premium').ok).toBe(true);
    expect(checkPerm('CREATE_LIVE_JAM', 'admin').ok).toBe(false);
    expect(checkPerm('SUBMIT_ARTIST_CONTENT', 'artist').ok).toBe(true);
    expect(checkPerm('SUBMIT_ARTIST_CONTENT', 'publisher').ok).toBe(false);
    expect(checkPerm('MANAGE_PUBLISHER_CONTENT', 'publisher').ok).toBe(true);
    expect(checkPerm('REVIEW_SUBMISSIONS', 'editor').ok).toBe(true);
    expect(checkPerm('REVIEW_SUBMISSIONS', 'artist').ok).toBe(false);
    expect(checkPerm('MANAGE_USERS', 'admin').ok).toBe(true);
    expect(checkPerm('MANAGE_USERS', 'editor').ok).toBe(false);
  });
});
