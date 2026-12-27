import path from 'node:path'

export const DEFAULT_WORKSPACES_ROOT = '/mnt/xworkmate'
export const DEFAULT_MAX_WORKSPACES_PER_TENANT = 5
export const DEFAULT_MAX_STORAGE_MB_PER_TENANT = 2048

export function sanitizeTenantId(raw) {
  const cleaned = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '_')
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error('invalid tenant_id')
  }
  return cleaned
}

export function resolveTenantWorkspaceRoot(tenantId, env = process.env) {
  const safeTenant = sanitizeTenantId(tenantId)
  const baseRoot = path.resolve((env.XWORKMATE_WORKSPACES_ROOT || DEFAULT_WORKSPACES_ROOT).trim())
  return path.join(baseRoot, 'tenants', safeTenant, 'workspaces')
}

export function assertPathWithinTenant(tenantRoot, targetPath) {
  const normalizedRoot = path.resolve(tenantRoot)
  const resolvedTarget = path.resolve(normalizedRoot, targetPath)
  const rel = path.relative(normalizedRoot, resolvedTarget)
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`path escape blocked outside tenant root: ${targetPath}`)
  }
  return resolvedTarget
}

export function evaluateWorkspaceQuota({ existingCount, requestedStorageMb = 0 }, env = process.env) {
  const maxWorkspaces = Number(env.XWORKMATE_TENANT_MAX_WORKSPACES || DEFAULT_MAX_WORKSPACES_PER_TENANT)
  const maxStorageMb = Number(env.XWORKMATE_TENANT_MAX_STORAGE_MB || DEFAULT_MAX_STORAGE_MB_PER_TENANT)
  if (existingCount >= maxWorkspaces) {
    return { allowed: false, code: 'workspace_quota_exceeded', maxWorkspaces }
  }
  if (requestedStorageMb > maxStorageMb) {
    return { allowed: false, code: 'storage_quota_exceeded', maxStorageMb }
  }
  return { allowed: true, maxWorkspaces, maxStorageMb }
}
