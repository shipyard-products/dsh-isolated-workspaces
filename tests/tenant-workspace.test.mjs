import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assertPathWithinTenant,
  evaluateWorkspaceQuota,
  resolveTenantWorkspaceRoot,
} from '../lib/tenant-workspace.js'

test('tenant workspace root confines paths and blocks traversal', () => {
  const root = resolveTenantWorkspaceRoot('Alice@svc.plus', { XWORKMATE_WORKSPACES_ROOT: '/mnt/xworkmate' })
  assert.equal(root, '/mnt/xworkmate/tenants/alice_svc.plus/workspaces')
  assert.equal(assertPathWithinTenant(root, 'proj-1'), '/mnt/xworkmate/tenants/alice_svc.plus/workspaces/proj-1')
  assert.throws(() => assertPathWithinTenant(root, '../../other-tenant/secret'), /path escape blocked/)
})

test('workspace quota enforces count and storage caps', () => {
  assert.equal(evaluateWorkspaceQuota({ existingCount: 2 }, { XWORKMATE_TENANT_MAX_WORKSPACES: '5' }).allowed, true)
  const denied = evaluateWorkspaceQuota({ existingCount: 5 }, { XWORKMATE_TENANT_MAX_WORKSPACES: '5' })
  assert.equal(denied.allowed, false)
  assert.equal(denied.code, 'workspace_quota_exceeded')
})
