import mongoose from 'mongoose';

export const ADMIN_AUDIT_ACTIONS = [
  'BOOTSTRAP_ADMIN',
  'LOGIN',
  'LOGOUT',
  'FAILED_LOGIN',
  'UNAUTHORIZED_ADMIN_PROBE',
  'VIEW_TEACHER',
  'VIEW_VERIFICATION_DOCS',
  'VERIFY_TEACHER',
  'REJECT_TEACHER',
  'SUSPEND_TEACHER',
  'REACTIVATE_TEACHER',
  'VIEW_AUDIT_LOGS',
  'VIEW_RELATIONSHIPS',
  'ASSIGN_STUDENT',
  'REASSIGN_STUDENT',
  'REMOVE_FROM_CLASS',
  'REVEAL_CONTACT',
  'RESOLVE_COMPLAINT',
  'ISSUE_WARNING',
  'RESTRICT_USER',
  'LIFT_RESTRICTION',
  'MODIFY_ENROLLMENT',
  'UPDATE_WAITLIST_STATUS',
  'SYSTEM_CONFIG_CHANGE',
];

const adminAuditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    actorRole: { type: String, required: true, immutable: true },
    action: { type: String, enum: ADMIN_AUDIT_ACTIONS, required: true, immutable: true },
    targetType: {
      type: String,
      enum: [
        'User',
        'TeacherProfile',
        'TeacherVerification',
        'ClassBatch',
        'TeacherStudentAssignment',
        'TeacherDemoBooking',
        'StudentTeacherEnrollment',
        'TeacherSubjectWaitlist',
        'ModerationCase',
        'ClassroomRestriction',
        'System',
      ],
      default: 'System',
      immutable: true,
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, immutable: true },
    metadata: { type: mongoose.Schema.Types.Mixed, immutable: true },
    ipAddress: { type: String, immutable: true },
    userAgent: { type: String, immutable: true },
    outcome: { type: String, enum: ['SUCCESS', 'FAILURE', 'DENIED'], default: 'SUCCESS', immutable: true },
    timestamp: { type: Date, default: Date.now, immutable: true },
  },
  { timestamps: false }
);

adminAuditLogSchema.index({ action: 1, timestamp: -1 });
adminAuditLogSchema.index({ targetType: 1, targetId: 1 });
adminAuditLogSchema.index({ actor: 1, timestamp: -1 });

// Enforce append-only immutability
for (const hook of ['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete']) {
  adminAuditLogSchema.pre(hook, function () {
    throw new Error('AdminAuditLog records are immutable and cannot be modified or deleted.');
  });
}

export async function recordAdminAudit({
  actor,
  actorRole = 'admin',
  action,
  targetType = 'System',
  targetId = null,
  metadata = {},
  req = null,
  outcome = 'SUCCESS',
}) {
  try {
    if (!actor) return null;
    const Model = mongoose.models.AdminAuditLog || AdminAuditLog;
    return await Model.create({
      actor,
      actorRole,
      action,
      targetType,
      targetId: targetId || undefined,
      metadata,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
      outcome,
      timestamp: new Date(),
    });
  } catch {
    return null;
  }
}

const AdminAuditLog = mongoose.models.AdminAuditLog || mongoose.model('AdminAuditLog', adminAuditLogSchema);
export default AdminAuditLog;
