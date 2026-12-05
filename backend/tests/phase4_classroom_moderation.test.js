import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { config } from '../src/config/env.js';
import { sanitizeInput } from '../src/middleware/sanitize.js';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';
import classroomRoutes from '../src/routes/classroom.routes.js';
import adminRoutes from '../src/routes/admin.routes.js';

import User from '../src/models/User.js';
import StudentProfile from '../src/models/StudentProfile.js';
import Roadmap from '../src/models/Roadmap.js';
import TeacherProfile from '../src/models/TeacherProfile.js';
import TeacherVerification from '../src/models/TeacherVerification.js';
import ClassBatch from '../src/models/ClassBatch.js';
import TeacherStudentAssignment from '../src/models/TeacherStudentAssignment.js';
import StudentContactPermission from '../src/models/StudentContactPermission.js';
import SensitiveDataAccessLog from '../src/models/SensitiveDataAccessLog.js';
import ModerationCase from '../src/models/ModerationCase.js';
import ClassroomRestriction from '../src/models/ClassroomRestriction.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';

import { maskPhone, maskEmail, isMinorStudent } from '../src/controllers/classroom.controller.js';

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(sanitizeInput);
  app.use('/api/v1', classroomRoutes, adminRoutes);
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

test('Phase 4 helpers: maskPhone, maskEmail, and isMinorStudent work accurately', () => {
  assert.equal(maskPhone('9876543210'), '******3210');
  assert.equal(maskPhone(''), null);
  assert.equal(maskEmail('rahul@example.com'), 'ra***@example.com');
  assert.equal(isMinorStudent({ educationLevel: '10th' }), true);
  assert.equal(isMinorStudent({ ageRange: '13-15' }), true);
  assert.equal(isMinorStudent({ educationLevel: 'undergraduate', ageRange: '19-22' }), false);
});

test('Phase 4 Integration: Classroom Isolation, Contact Masking, Minor Consent, Moderation & Audit Logs', async (t) => {
  const teacherAId = new mongoose.Types.ObjectId();
  const teacherBId = new mongoose.Types.ObjectId();
  const teacherAProfileId = new mongoose.Types.ObjectId();
  const teacherBProfileId = new mongoose.Types.ObjectId();
  const unverifiedTeacherProfileId = new mongoose.Types.ObjectId();
  const minorStudentId = new mongoose.Types.ObjectId();
  const unassignedStudentId = new mongoose.Types.ObjectId();
  const parentId = new mongoose.Types.ObjectId();
  const unrelatedParentId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const teacherAToken = makeToken(teacherAId);
  const minorStudentToken = makeToken(minorStudentId);
  const parentToken = makeToken(parentId);
  const unrelatedParentToken = makeToken(unrelatedParentId);
  const adminToken = makeToken(adminId);

  const batches = [];
  const assignments = [];
  const contactPermissions = [];
  const sensitiveLogs = [];
  const moderationCases = [];
  const restrictions = [];
  const adminAudits = [];

  const teacherAProfile = {
    _id: teacherAProfileId,
    user: teacherAId,
    displayName: 'Prof. Verma',
    isVerified: true,
    verificationStatus: 'verified',
    accountStatus: 'active',
  };
  const teacherBProfile = {
    _id: teacherBProfileId,
    user: teacherBId,
    displayName: 'Prof. Mehta',
    isVerified: true,
    verificationStatus: 'verified',
    accountStatus: 'active',
  };
  const unverifiedTeacherProfile = {
    _id: unverifiedTeacherProfileId,
    user: new mongoose.Types.ObjectId(),
    displayName: 'Unverified Tutor',
    isVerified: false,
    verificationStatus: 'unverified',
    accountStatus: 'active',
  };

  t.mock.method(User, 'findById', (id) => {
    const map = {
      [String(teacherAId)]: { _id: teacherAId, role: 'teacher', isActive: true, name: 'Prof. Verma' },
      [String(teacherBId)]: { _id: teacherBId, role: 'teacher', isActive: true, name: 'Prof. Mehta' },
      [String(minorStudentId)]: {
        _id: minorStudentId,
        role: 'student',
        isActive: true,
        name: 'Aarav Kumar',
        phone: '9876501234',
        email: 'aarav@student.in',
        parent: parentId,
      },
      [String(unassignedStudentId)]: {
        _id: unassignedStudentId,
        role: 'student',
        isActive: true,
        name: 'Other Student',
        phone: '9111112222',
        email: 'other@student.in',
      },
      [String(parentId)]: {
        _id: parentId,
        role: 'parent',
        isActive: true,
        name: 'Parent Kumar',
        phone: '9988776655',
        email: 'parent@kumar.in',
        children: [minorStudentId],
      },
      [String(unrelatedParentId)]: {
        _id: unrelatedParentId,
        role: 'parent',
        isActive: true,
        name: 'Stranger Parent',
        children: [],
      },
      [String(adminId)]: { _id: adminId, role: 'admin', isActive: true, name: 'Super Admin', email: 'admin@meraraasta.in' },
    };
    const found = map[String(id)] || null;
    const p = Promise.resolve(found);
    p.select = async () => found;
    return p;
  });

  t.mock.method(StudentProfile, 'findOne', async ({ user }) => {
    if (String(user) === String(minorStudentId)) {
      return { user: minorStudentId, educationLevel: '11th', ageRange: '16-18', stream: 'PCM' };
    }
    return null;
  });
  t.mock.method(StudentProfile, 'find', async () => [
    { user: minorStudentId, educationLevel: '11th', ageRange: '16-18', stream: 'PCM' },
  ]);

  t.mock.method(Roadmap, 'findOne', () => {
    const res = { title: 'Path to Software Engineer', overallProgress: 40 };
    const p = Promise.resolve(res);
    p.select = async () => res;
    return p;
  });

  t.mock.method(TeacherProfile, 'findOne', async ({ user }) => {
    if (String(user) === String(teacherAId)) return teacherAProfile;
    if (String(user) === String(teacherBId)) return teacherBProfile;
    return null;
  });
  t.mock.method(TeacherProfile, 'findById', async (id) => {
    if (String(id) === String(teacherAProfileId)) return teacherAProfile;
    if (String(id) === String(teacherBProfileId)) return teacherBProfile;
    if (String(id) === String(unverifiedTeacherProfileId)) return unverifiedTeacherProfile;
    return null;
  });

  t.mock.method(ClassBatch, 'find', () => ({ sort: async () => batches }));
  t.mock.method(ClassBatch, 'create', async (doc) => {
    const b = { _id: new mongoose.Types.ObjectId(), ...doc };
    batches.push(b);
    return b;
  });

  t.mock.method(TeacherStudentAssignment, 'find', (filter = {}) => {
    const filtered = assignments.filter((a) => {
      if (filter.teacherUser && String(a.teacherUser) !== String(filter.teacherUser)) return false;
      if (filter.status?.$in && !filter.status.$in.includes(a.status)) return false;
      return true;
    });
    const hydrated = filtered.map((a) => ({
      ...a,
      student: { _id: minorStudentId, name: 'Aarav Kumar', phone: '9876501234', email: 'aarav@student.in', parent: parentId },
      teacherProfile: String(a.teacherProfile) === String(teacherAProfileId) ? teacherAProfile : teacherBProfile,
      batch: null,
    }));
    const chain = {
      populate() { return this; },
      sort: async () => hydrated,
    };
    return chain;
  });

  t.mock.method(TeacherStudentAssignment, 'findOne', async (filter = {}) => {
    return (
      assignments.find(
        (a) =>
          String(a.teacherUser) === String(filter.teacherUser) &&
          String(a.student) === String(filter.student) &&
          (!filter.status?.$in || filter.status.$in.includes(a.status))
      ) || null
    );
  });

  t.mock.method(TeacherStudentAssignment, 'findById', async (id) =>
    assignments.find((a) => String(a._id) === String(id)) || null
  );

  t.mock.method(TeacherStudentAssignment, 'create', async (doc) => {
    const item = {
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      teacherNotes: [],
      ...doc,
      save: async function () { return this; },
    };
    assignments.push(item);
    return item;
  });

  t.mock.method(TeacherStudentAssignment, 'updateMany', async (filter, update) => {
    assignments.forEach((a) => {
      if (String(a.teacherUser) === String(filter.teacherUser) && String(a.student) === String(filter.student)) {
        Object.assign(a, update.$set);
      }
    });
    return { acknowledged: true };
  });

  t.mock.method(StudentContactPermission, 'find', async () => contactPermissions);
  t.mock.method(StudentContactPermission, 'findOne', async ({ teacherUser, student }) =>
    contactPermissions.find((p) => String(p.teacherUser) === String(teacherUser) && String(p.student) === String(student)) || null
  );
  t.mock.method(StudentContactPermission, 'findOneAndUpdate', async (filter, update) => {
    let existing = contactPermissions.find(
      (p) => String(p.teacherUser) === String(filter.teacherUser) && String(p.student) === String(filter.student)
    );
    if (!existing) {
      existing = {
        _id: new mongoose.Types.ObjectId(),
        ...(update.$setOnInsert || {}),
        ...(update.$set || {}),
        save: async function () { return this; },
      };
      contactPermissions.push(existing);
    } else if (update.$set) {
      Object.assign(existing, update.$set);
    }
    return existing;
  });

  t.mock.method(SensitiveDataAccessLog, 'create', async (doc) => {
    const log = { _id: new mongoose.Types.ObjectId(), timestamp: new Date(), ...doc };
    sensitiveLogs.push(log);
    return log;
  });
  t.mock.method(SensitiveDataAccessLog, 'find', () => ({
    populate() { return this; },
    sort() { return this; },
    limit: async () => sensitiveLogs,
  }));

  t.mock.method(ModerationCase, 'create', async (doc) => {
    const c = { _id: new mongoose.Types.ObjectId(), ...doc, save: async function () { return this; } };
    moderationCases.push(c);
    return c;
  });
  t.mock.method(ModerationCase, 'find', (filter = {}) => ({
    populate() { return this; },
    sort: async () => moderationCases.filter((m) => !filter.reporter || String(m.reporter) === String(filter.reporter)),
  }));
  t.mock.method(ModerationCase, 'findById', async (id) =>
    moderationCases.find((m) => String(m._id) === String(id)) || null
  );

  t.mock.method(ClassroomRestriction, 'find', async () => restrictions.filter((r) => r.isActive));
  t.mock.method(ClassroomRestriction, 'findOne', async ({ restrictedBy, restrictedUser }) =>
    restrictions.find(
      (r) => String(r.restrictedBy) === String(restrictedBy) && String(r.restrictedUser) === String(restrictedUser) && r.isActive
    ) || null
  );
  t.mock.method(ClassroomRestriction, 'findOneAndUpdate', async (filter, update) => {
    const item = { _id: new mongoose.Types.ObjectId(), ...update.$set };
    restrictions.push(item);
    return item;
  });
  t.mock.method(ClassroomRestriction, 'create', async (doc) => {
    const item = { _id: new mongoose.Types.ObjectId(), ...doc };
    restrictions.push(item);
    return item;
  });

  t.mock.method(AdminAuditLog, 'create', async (doc) => {
    const entry = { _id: new mongoose.Types.ObjectId(), ...doc };
    adminAudits.push(entry);
    return entry;
  });

  await withServer(async (baseUrl) => {
    // 1. Admin cannot assign an unverified teacher
    const badAssign = await reqJson(`${baseUrl}/admin/relationships/assign`, {
      method: 'POST',
      token: adminToken,
      body: { teacherProfileId: String(unverifiedTeacherProfileId), studentId: String(minorStudentId), subject: 'Physics' },
    });
    assert.equal(badAssign.status, 400);

    // 2. Admin assigns verified Teacher A to Minor Student (sets isMinor=true, guardianConsentStatus='pending')
    const assignRes = await reqJson(`${baseUrl}/admin/relationships/assign`, {
      method: 'POST',
      token: adminToken,
      body: { teacherProfileId: String(teacherAProfileId), studentId: String(minorStudentId), subject: 'Physics' },
    });
    assert.equal(assignRes.status, 201);
    assert.equal(assignRes.json.data.assignment.isMinor, true);
    assert.equal(assignRes.json.data.assignment.guardianConsentStatus, 'pending');
    const assignmentId = assignRes.json.data.assignment._id;

    // 3. Teacher creates batch & lists assigned students with contacts MASKED by default
    const batchRes = await reqJson(`${baseUrl}/teacher/classroom/batches`, {
      method: 'POST',
      token: teacherAToken,
      body: { name: 'Class 11 PCM', subject: 'Physics', mode: 'online' },
    });
    assert.equal(batchRes.status, 201);

    const listStu = await reqJson(`${baseUrl}/teacher/classroom/students`, { token: teacherAToken });
    assert.equal(listStu.status, 200);
    assert.equal(listStu.json.data.students.length, 1);
    assert.equal(listStu.json.data.students[0].contactsMasked, true);
    assert.equal(listStu.json.data.students[0].maskedPhone, '******1234');

    // 4. Teacher blocked (403) from viewing an UNASSIGNED student
    const unassignedDetail = await reqJson(`${baseUrl}/teacher/classroom/students/${unassignedStudentId}`, {
      token: teacherAToken,
    });
    assert.equal(unassignedDetail.status, 403);

    // 5. Teacher blocked (403) from revealing minor contact before guardian consent + audit logged
    const revealBeforeConsent = await reqJson(`${baseUrl}/teacher/classroom/students/${minorStudentId}/reveal-contact`, {
      method: 'POST',
      token: teacherAToken,
      body: { dataType: 'STUDENT_PHONE', reason: 'Schedule parent teacher call' },
    });
    assert.equal(revealBeforeConsent.status, 403);
    assert.ok(sensitiveLogs.some((l) => l.outcome === 'DENIED_MINOR_NO_CONSENT'));

    // 6. Unrelated parent blocked (403) from modifying guardian consent
    const badParentConsent = await reqJson(`${baseUrl}/parent/children/${minorStudentId}/guardian-consent`, {
      method: 'POST',
      token: unrelatedParentToken,
      body: { teacherUserId: String(teacherAId), guardianConsentStatus: 'approved', studentPhoneRevealAllowed: true },
    });
    assert.equal(badParentConsent.status, 403);

    // 7. Linked parent approves guardian consent + phone reveal -> Teacher reveal succeeds & logs audit
    const goodConsent = await reqJson(`${baseUrl}/parent/children/${minorStudentId}/guardian-consent`, {
      method: 'POST',
      token: parentToken,
      body: {
        teacherUserId: String(teacherAId),
        guardianConsentStatus: 'approved',
        studentPhoneRevealAllowed: true,
        parentContactRevealAllowed: true,
      },
    });
    assert.equal(goodConsent.status, 200);

    const revealAfterConsent = await reqJson(`${baseUrl}/teacher/classroom/students/${minorStudentId}/reveal-contact`, {
      method: 'POST',
      token: teacherAToken,
      body: { dataType: 'PARENT_CONTACT', reason: 'Discuss exam progress with parent' },
    });
    assert.equal(revealAfterConsent.status, 200);
    assert.equal(revealAfterConsent.json.data.revealedValue.phone, '9988776655');
    assert.ok(sensitiveLogs.some((l) => l.outcome === 'GRANTED' && l.dataType === 'PARENT_CONTACT'));
    assert.ok(adminAudits.some((a) => a.action === 'REVEAL_CONTACT'));

    // 8. Teacher CANNOT permanently delete student account/history (403)
    const delAttempt = await reqJson(`${baseUrl}/teacher/classroom/students/${minorStudentId}`, {
      method: 'DELETE',
      token: teacherAToken,
    });
    assert.equal(delAttempt.status, 403);

    // 9. Teacher restricts student classroom interaction -> safety reporting remains accessible!
    const restrictRes = await reqJson(`${baseUrl}/teacher/classroom/students/${minorStudentId}/restrict`, {
      method: 'POST',
      token: teacherAToken,
      body: { reason: 'Repeated classroom disruption during live quiz' },
    });
    assert.equal(restrictRes.status, 200);
    assert.equal(restrictRes.json.data.restriction.canReportSafety, true);
    assert.equal(restrictRes.json.data.restriction.canContactAdmin, true);

    const safetyReport = await reqJson(`${baseUrl}/moderation/reports`, {
      method: 'POST',
      token: minorStudentToken,
      body: {
        reportedUserId: String(teacherAId),
        category: 'safety_concern',
        description: 'Submitting safety report to Super Admin for review.',
      },
    });
    assert.equal(safetyReport.status, 201);
    const complaintId = safetyReport.json.data.report._id;

    // 10. Teacher requests reassignment & Admin resolves both complaint + reassignment cleanly
    const reqRem = await reqJson(`${baseUrl}/teacher/classroom/students/${minorStudentId}/request-removal`, {
      method: 'POST',
      token: teacherAToken,
      body: { requestType: 'reassignment', reason: 'Student requested different timing slot' },
    });
    assert.equal(reqRem.status, 200);
    assert.equal(reqRem.json.data.assignment.status, 'reassignment_requested');

    const adminReassign = await reqJson(`${baseUrl}/admin/relationships/reassign`, {
      method: 'POST',
      token: adminToken,
      body: {
        assignmentId: String(assignmentId),
        action: 'reassign',
        newTeacherProfileId: String(teacherBProfileId),
        note: 'Reassigned to evening batch teacher',
      },
    });
    assert.equal(adminReassign.status, 200);
    assert.equal(adminReassign.json.data.previousAssignment.status, 'removed');
    assert.equal(String(adminReassign.json.data.newAssignment.teacherProfile), String(teacherBProfileId));

    const resolveComp = await reqJson(`${baseUrl}/admin/complaints/${complaintId}/resolve`, {
      method: 'PATCH',
      token: adminToken,
      body: { resolutionAction: 'warning', resolutionNotes: 'Reviewed case and issued formal warning.' },
    });
    assert.equal(resolveComp.status, 200);
    assert.equal(resolveComp.json.data.complaint.status, 'resolved');
    assert.ok(adminAudits.some((a) => a.action === 'ISSUE_WARNING'));
  });
});
