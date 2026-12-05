import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import User from '../models/User.js';
import AdminAuditLog, { recordAdminAudit } from '../models/AdminAuditLog.js';

/**
 * Safe pre-flight check for duplicate admin users before syncing the partial unique index.
 * Never auto-deletes records; reports duplicates so an operator can resolve them safely.
 */
export async function checkDuplicateAdmins(UserModel = User) {
  const admins = await UserModel.find({ role: 'admin' }).select('_id email name createdAt');
  if (admins.length > 1) {
    const summary = admins.map((a) => `${a.email} (${a._id})`).join(', ');
    throw new Error(
      `Duplicate admin accounts detected (${admins.length}): ${summary}. ` +
      `Resolve duplicates manually before enforcing single-admin partial unique index.`
    );
  }
  return admins;
}

/**
 * Idempotent Super Admin bootstrap using environment secrets.
 * Halts if a different admin already exists or if secrets are missing/weak.
 */
export async function bootstrapSuperAdmin({
  env = process.env,
  UserModel = User,
  AuditModel = AdminAuditLog,
} = {}) {
  const email = String(env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(env.SUPER_ADMIN_PASSWORD || '');
  const bootstrapSecret = String(env.BOOTSTRAP_SECRET || '');
  const name = String(env.SUPER_ADMIN_NAME || 'Mera Raasta Super Admin').trim();

  if (!email || !password || !bootstrapSecret) {
    throw new Error('SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD, and BOOTSTRAP_SECRET are required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('SUPER_ADMIN_EMAIL must be a valid email address.');
  }
  if (password.length < 12) {
    throw new Error('SUPER_ADMIN_PASSWORD must be at least 12 characters long.');
  }
  if (bootstrapSecret.length < 16) {
    throw new Error('BOOTSTRAP_SECRET must be at least 16 characters long.');
  }

  const existingAdmins = await checkDuplicateAdmins(UserModel);
  if (existingAdmins.length === 1) {
    const existing = existingAdmins[0];
    if (String(existing.email).toLowerCase() === email) {
      return {
        status: 'already_exists',
        alreadyBootstrapped: true,
        admin: { id: existing._id, email: existing.email, role: 'admin' },
      };
    }
    throw new Error(
      `A Super Admin (${existing.email}) already exists. Only one Super Admin is permitted on this platform.`
    );
  }

  const emailOwner = await UserModel.findOne({ email });
  if (emailOwner) {
    throw new Error(`Email ${email} is already in use by a non-admin account (${emailOwner.role}).`);
  }

  if (typeof UserModel.syncIndexes === 'function') {
    await UserModel.syncIndexes();
  }

  const adminUser = await UserModel.create({
    name,
    email,
    password,
    role: 'admin',
    isActive: true,
    isEmailVerified: true,
    permissions: ['SUPER_ADMIN'],
  });

  if (AuditModel && typeof AuditModel.create === 'function') {
    await AuditModel.create({
      actor: adminUser._id,
      actorRole: 'admin',
      action: 'BOOTSTRAP_ADMIN',
      targetType: 'User',
      targetId: adminUser._id,
      metadata: { email: adminUser.email },
      outcome: 'SUCCESS',
      timestamp: new Date(),
    });
  } else {
    await recordAdminAudit({
      actor: adminUser._id,
      actorRole: 'admin',
      action: 'BOOTSTRAP_ADMIN',
      targetType: 'User',
      targetId: adminUser._id,
      metadata: { email: adminUser.email },
      outcome: 'SUCCESS',
    });
  }

  return {
    status: 'created',
    alreadyBootstrapped: false,
    admin: { id: adminUser._id, email: adminUser.email, role: adminUser.role },
  };
}

async function runCli() {
  if (!config.mongoUri) {
    console.error('MONGO_URI is required to run bootstrapAdmin.');
    process.exit(1);
  }
  await mongoose.connect(config.mongoUri);
  try {
    const res = await bootstrapSuperAdmin();
    console.log('[bootstrapAdmin]', res.status, res.admin.email);
  } finally {
    await mongoose.disconnect();
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  runCli().catch((err) => {
    console.error('[bootstrapAdmin] Error:', err.message);
    process.exit(1);
  });
}
