import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { config } from '../src/config/env.js';
import { sanitizeInput } from '../src/middleware/sanitize.js';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';
import authRoutes from '../src/routes/auth.routes.js';
import profileRoutes from '../src/routes/profile.routes.js';
import teacherRoutes from '../src/routes/teacher.routes.js';
import adminRoutes from '../src/routes/admin.routes.js';

import User from '../src/models/User.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';
import TeacherProfile from '../src/models/TeacherProfile.js';
import TeacherVerification from '../src/models/TeacherVerification.js';
import TeacherAvailability from '../src/models/TeacherAvailability.js';
import TeacherReview from '../src/models/TeacherReview.js';
import TeacherStudentAssignment from '../src/models/TeacherStudentAssignment.js';
import ModerationCase from '../src/models/ModerationCase.js';
import StudentTeacherEnrollment from '../src/models/StudentTeacherEnrollment.js';
import TeacherDemoBooking from '../src/models/TeacherDemoBooking.js';
import TeacherSubjectWaitlist from '../src/models/TeacherSubjectWaitlist.js';
import Activity from '../src/models/Activity.js';

import { checkDuplicateAdmins, bootstrapSuperAdmin } from '../src/utils/bootstrapAdmin.js';
import { sanitizePublicTeacherProfile } from '../src/controllers/teacher.controller.js';

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(sanitizeInput);
  app.use('/api/v1', authRoutes, profileRoutes, teacherRoutes, adminRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

function makeToken(userId) {
  return jwt.sign({ id: String(userId) }, config.jwtAccessSecret, { expiresIn: '15m' });
}

async function withServer(fn) {
  const app = createTestApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function reqJson(url, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
}

test('User schema enforces partial unique index on role === admin', () => {
  const indexes = User.schema.indexes();
  const adminIdx = indexes.find(
    ([fields, opts]) =>
      fields.role === 1 &&
      opts.unique === true &&
      opts.partialFilterExpression?.role === 'admin'
  );
  assert.ok(adminIdx, 'Partial unique index for single admin must exist on User schema');
});

test('bootstrapSuperAdmin validates secrets, prevents duplicates, and runs idempotently', async () => {
  await assert.rejects(
    () => bootstrapSuperAdmin({ env: { SUPER_ADMIN_EMAIL: 'a@b.com', SUPER_ADMIN_PASSWORD: 'short', BOOTSTRAP_SECRET: 'short' } }),
    /at least 12 characters/i
  );

  // Duplicate admin safeguard halts without deleting
  const dupMockModel = {
    find: () => ({
      select: async () => [
        { _id: '1', email: 'a@x.com' },
        { _id: '2', email: 'b@x.com' },
      ],
    }),
  };
  await assert.rejects(() => checkDuplicateAdmins(dupMockModel), /Duplicate admin accounts detected/i);

  // Idempotent when matching admin exists
  const existingModel = {
    find: () => ({
      select: async () => [{ _id: '101', email: 'admin@meraraasta.in', role: 'admin' }],
    }),
  };
  const idemRes = await bootstrapSuperAdmin({
    env: {
      SUPER_ADMIN_EMAIL: 'admin@meraraasta.in',
      SUPER_ADMIN_PASSWORD: 'StrongAdminPassword!123',
      BOOTSTRAP_SECRET: 'super_secret_bootstrap_key_2026',
    },
    UserModel: existingModel,
  });
  assert.equal(idemRes.status, 'already_exists');
  assert.equal(idemRes.alreadyBootstrapped, true);

  // Halts if a different admin already exists
  await assert.rejects(
    () =>
      bootstrapSuperAdmin({
        env: {
          SUPER_ADMIN_EMAIL: 'other@meraraasta.in',
          SUPER_ADMIN_PASSWORD: 'StrongAdminPassword!123',
          BOOTSTRAP_SECRET: 'super_secret_bootstrap_key_2026',
        },
        UserModel: existingModel,
      }),
    /Only one Super Admin is permitted/i
  );
});

test('sanitizePublicTeacherProfile strips private contact and ID verification fields', () => {
  const sanitized = sanitizePublicTeacherProfile({
    _id: new mongoose.Types.ObjectId(),
    displayName: 'Prof. Sharma',
    highestQualification: 'M.Sc Physics',
    yearsOfExperience: 8,
    isVerified: true,
    verificationStatus: 'verified',
    accountStatus: 'active',
    personalPhone: '9999999999',
    personalEmail: 'private@sharma.in',
    residentialAddress: 'Secret House 123',
    idProofType: 'aadhaar_masked',
    idProofLast4: '1234',
    idProofDocumentUrl: 'https://vault/id.pdf',
    verificationRemarks: 'Internal admin note',
  });

  assert.equal(sanitized.displayName, 'Prof. Sharma');
  assert.equal(sanitized.verificationBadge, 'Verified');
  assert.equal(sanitized.personalPhone, undefined);
  assert.equal(sanitized.personalEmail, undefined);
  assert.equal(sanitized.residentialAddress, undefined);
  assert.equal(sanitized.idProofDocumentUrl, undefined);
  assert.equal(sanitized.idProofLast4, undefined);
  assert.equal(sanitized.verificationRemarks, undefined);
});

test('Phase 3 API Integration: Role Escalation, Super Admin Security, Teacher Privacy & Audit Logs', async (t) => {
  const studentId = new mongoose.Types.ObjectId();
  const teacherId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const teacherProfileId = new mongoose.Types.ObjectId();
  const unverifiedProfileId = new mongoose.Types.ObjectId();

  const studentToken = makeToken(studentId);
  const teacherToken = makeToken(teacherId);
  const adminToken = makeToken(adminId);

  const auditLogs = [];

  const verifiedProfile = {
    _id: teacherProfileId,
    user: teacherId,
    displayName: 'Dr. Anita Verma',
    highestQualification: 'Ph.D Chemistry',
    yearsOfExperience: 10,
    subjects: [{ subjectName: 'Chemistry', chapters: ['Organic', 'Electrochemistry'] }],
    teachingModes: ['online', 'hybrid'],
    languages: ['English', 'Hindi'],
    location: { city: 'Lucknow', district: 'Lucknow', state: 'UP' },
    isVerified: true,
    verificationStatus: 'verified',
    accountStatus: 'active',
    verifiedAt: new Date(),
    save: async function () { return this; },
  };

  const unverifiedProfile = {
    _id: unverifiedProfileId,
    user: new mongoose.Types.ObjectId(),
    displayName: 'New Unverified Tutor',
    highestQualification: 'B.Tech',
    yearsOfExperience: 1,
    subjects: [{ subjectName: 'Maths', chapters: ['Calculus'] }],
    teachingModes: ['online'],
    languages: ['English'],
    isVerified: false,
    verificationStatus: 'pending_review',
    accountStatus: 'active',
    save: async function () { return this; },
  };

  let storedVerification = {
    _id: new mongoose.Types.ObjectId(),
    teacherProfile: teacherProfileId,
    user: teacherId,
    personalPhone: '9876543210',
    personalEmail: 'anita.private@example.com',
    idProofType: 'aadhaar_masked',
    idProofLast4: '4321',
    idProofDocumentUrl: 'https://private-vault/doc.pdf',
    submissionStatus: 'submitted',
  };

  let storedAvailability = {
    teacherProfile: teacherProfileId,
    user: teacherId,
    timezone: 'Asia/Kolkata',
    isAcceptingStudents: true,
    weeklySlots: [{ day: 'Monday', startTime: '17:00', endTime: '18:30', mode: 'online', isBooked: false }],
  };

  t.mock.method(Activity, 'create', async () => ({}));

  t.mock.method(User, 'findById', async (id) => {
    if (String(id) === String(studentId)) return { _id: studentId, role: 'student', isActive: true, name: 'Student One' };
    if (String(id) === String(teacherId)) return { _id: teacherId, role: 'teacher', isActive: true, name: 'Dr. Anita Verma' };
    if (String(id) === String(adminId)) return { _id: adminId, role: 'admin', isActive: true, name: 'Super Admin', email: 'admin@meraraasta.in' };
    return null;
  });

  t.mock.method(User, 'countDocuments', async (filter = {}) => {
    if (filter.role === 'student') return 12;
    if (filter.role === 'parent') return 3;
    if (filter.role === 'mentor') return 2;
    return 0;
  });

  t.mock.method(AdminAuditLog, 'create', async (doc) => {
    const entry = { _id: new mongoose.Types.ObjectId(), ...doc };
    auditLogs.push(entry);
    return entry;
  });

  t.mock.method(AdminAuditLog, 'countDocuments', async () => auditLogs.length);
  t.mock.method(AdminAuditLog, 'find', () => ({
    populate() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit: async () => auditLogs,
  }));

  t.mock.method(TeacherProfile, 'find', (filter = {}) => {
    const all = [verifiedProfile, unverifiedProfile];
    const filtered = all.filter((p) => {
      if (filter.isVerified === true && !p.isVerified) return false;
      if (filter.verificationStatus === 'verified' && p.verificationStatus !== 'verified') return false;
      return true;
    });
    return {
      populate() { return this; },
      sort() { return this; },
      skip() { return this; },
      limit: async () => filtered,
    };
  });

  t.mock.method(TeacherProfile, 'countDocuments', async (filter = {}) => {
    const all = [verifiedProfile, unverifiedProfile];
    return all.filter((p) => {
      if (filter.isVerified === true && !p.isVerified) return false;
      if (filter.verificationStatus && typeof filter.verificationStatus === 'string' && p.verificationStatus !== filter.verificationStatus) return false;
      if (filter.accountStatus && p.accountStatus !== filter.accountStatus) return false;
      return true;
    }).length;
  });

  t.mock.method(TeacherProfile, 'findOne', async (q) => {
    if (String(q?.user) === String(teacherId)) return verifiedProfile;
    return null;
  });

  t.mock.method(TeacherProfile, 'findById', (id) => {
    const found =
      String(id) === String(teacherProfileId)
        ? verifiedProfile
        : String(id) === String(unverifiedProfileId)
          ? unverifiedProfile
          : null;
    const p = Promise.resolve(found);
    p.populate = async () => found;
    return p;
  });

  t.mock.method(TeacherVerification, 'findOne', async () => storedVerification);
  t.mock.method(TeacherVerification, 'findOneAndUpdate', async (_q, update) => {
    storedVerification = { ...storedVerification, ...(update?.$set || {}) };
    return storedVerification;
  });
  t.mock.method(TeacherVerification, 'countDocuments', async () => 1);

  t.mock.method(TeacherAvailability, 'findOne', async () => storedAvailability);
  t.mock.method(TeacherAvailability, 'findOneAndUpdate', async (_q, update) => {
    storedAvailability = { ...storedAvailability, ...(update?.$set || {}) };
    return storedAvailability;
  });

  t.mock.method(TeacherReview, 'find', () => ({
    populate() { return this; },
    sort() { return this; },
    limit: async () => [],
  }));
  t.mock.method(TeacherStudentAssignment, 'countDocuments', async () => 0);
  t.mock.method(ModerationCase, 'countDocuments', async () => 0);
  t.mock.method(StudentTeacherEnrollment, 'countDocuments', async () => 0);
  t.mock.method(TeacherDemoBooking, 'countDocuments', async () => 0);
  t.mock.method(TeacherSubjectWaitlist, 'countDocuments', async () => 0);

  await withServer(async (baseUrl) => {
    // 1. Public signup with role: 'admin' rejected with 400
    const adminSignup = await reqJson(`${baseUrl}/auth/register`, {
      method: 'POST',
      body: {
        name: 'Hacker',
        email: 'hacker@test.com',
        password: 'Password123!',
        role: 'admin',
      },
    });
    assert.equal(adminSignup.status, 400);

    const teacherRouteAdminSignup = await reqJson(`${baseUrl}/auth/register-teacher`, {
      method: 'POST',
      body: {
        name: 'Hacker2',
        email: 'hacker2@test.com',
        password: 'Password123!',
        role: 'admin',
      },
    });
    assert.equal(teacherRouteAdminSignup.status, 400);

    // 2. Role escalation blocked on profile update APIs
    const escAuthProfile = await reqJson(`${baseUrl}/auth/profile`, {
      method: 'PUT',
      token: studentToken,
      body: { name: 'Updated', role: 'admin' },
    });
    assert.equal(escAuthProfile.status, 400);

    const escStudentProfile = await reqJson(`${baseUrl}/profile`, {
      method: 'PUT',
      token: studentToken,
      body: { role: 'admin' },
    });
    assert.equal(escStudentProfile.status, 400);

    // 3. Super Admin endpoints block unauthenticated (401) & non-admin roles (403 + audit log)
    const unauthAdmin = await reqJson(`${baseUrl}/admin/foundation/stats`);
    assert.equal(unauthAdmin.status, 401);

    const studentProbeAdmin = await reqJson(`${baseUrl}/admin/foundation/stats`, { token: studentToken });
    assert.equal(studentProbeAdmin.status, 403);
    assert.ok(auditLogs.some((l) => l.action === 'UNAUTHORIZED_ADMIN_PROBE' && l.outcome === 'DENIED'));

    const teacherProbeAdmin = await reqJson(`${baseUrl}/admin/teachers`, { token: teacherToken });
    assert.equal(teacherProbeAdmin.status, 403);

    // 4. Super Admin gets real DB counts
    const adminStats = await reqJson(`${baseUrl}/admin/foundation/stats`, { token: adminToken });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.json.data.stats.users.students, 12);
    assert.equal(adminStats.json.data.stats.teachers.total, 2);
    assert.equal(adminStats.json.data.stats.teachers.verified, 1);

    // 5. Public teacher directory defaults to verified only, separates unverified when requested, and leaks zero private docs
    const pubDefault = await reqJson(`${baseUrl}/teachers`);
    assert.equal(pubDefault.status, 200);
    assert.equal(pubDefault.json.data.teachers.length, 1);
    assert.equal(pubDefault.json.data.teachers[0].isVerified, true);
    assert.equal(pubDefault.json.data.teachers[0].personalPhone, undefined);

    const pubAll = await reqJson(`${baseUrl}/teachers?includeUnverified=true`);
    assert.equal(pubAll.status, 200);
    assert.equal(pubAll.json.data.verifiedTeachers.length, 1);
    assert.equal(pubAll.json.data.unverifiedTeachers.length, 1);

    const pubDetail = await reqJson(`${baseUrl}/teachers/${teacherProfileId}`);
    assert.equal(pubDetail.status, 200);
    assert.equal(pubDetail.json.data.teacher.personalPhone, undefined);
    assert.equal(pubDetail.json.data.teacher.idProofDocumentUrl, undefined);
    assert.equal(pubDetail.json.data.teacher.availability.weeklySlots.length, 1);

    // 6. Teacher self-verification bypass blocked (400)
    const selfVerifyAttempt = await reqJson(`${baseUrl}/teachers/me/profile`, {
      method: 'PUT',
      token: teacherToken,
      body: { isVerified: true, verificationStatus: 'verified' },
    });
    assert.equal(selfVerifyAttempt.status, 400);

    // 7. Teacher availability validation & update
    const badSlot = await reqJson(`${baseUrl}/teachers/me/availability`, {
      method: 'PUT',
      token: teacherToken,
      body: { weeklySlots: [{ day: 'Monday', startTime: '99:99', endTime: '18:00' }] },
    });
    assert.equal(badSlot.status, 400);

    const goodSlot = await reqJson(`${baseUrl}/teachers/me/availability`, {
      method: 'PUT',
      token: teacherToken,
      body: { weeklySlots: [{ day: 'Tuesday', startTime: '16:00', endTime: '17:30', mode: 'online' }] },
    });
    assert.equal(goodSlot.status, 200);

    // 8. Teacher submits verification -> moves to pending_review, isVerified stays false
    const submitVerif = await reqJson(`${baseUrl}/teachers/me/verification`, {
      method: 'POST',
      token: teacherToken,
      body: { idProofType: 'aadhaar_masked', idProofLast4: '4321', idProofDocumentUrl: 'https://vault/id.pdf' },
    });
    assert.equal(submitVerif.status, 200);
    assert.equal(submitVerif.json.data.verificationStatus, 'pending_review');
    assert.equal(verifiedProfile.isVerified, false);

    // 9. Admin inspects teacher docs & approves verification + audit logged
    const inspectTeacher = await reqJson(`${baseUrl}/admin/teachers/${teacherProfileId}`, { token: adminToken });
    assert.equal(inspectTeacher.status, 200);
    assert.equal(inspectTeacher.json.data.verification.personalPhone, '9876543210');

    const badReject = await reqJson(`${baseUrl}/admin/teachers/${teacherProfileId}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { decision: 'rejected', remarks: '' },
    });
    assert.equal(badReject.status, 400);

    const approveTeacher = await reqJson(`${baseUrl}/admin/teachers/${teacherProfileId}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { decision: 'verified', remarks: 'Degrees and ID verified' },
    });
    assert.equal(approveTeacher.status, 200);
    assert.equal(approveTeacher.json.data.teacher.isVerified, true);
    assert.ok(auditLogs.some((l) => l.action === 'VERIFY_TEACHER' && l.outcome === 'SUCCESS'));

    // 10. Admin audit logs viewer
    const logsRes = await reqJson(`${baseUrl}/admin/audit-logs`, { token: adminToken });
    assert.equal(logsRes.status, 200);
    assert.ok(logsRes.json.data.logs.length >= 3);
  });
});
