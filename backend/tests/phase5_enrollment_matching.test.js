import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { config } from '../src/config/env.js';
import { sanitizeInput } from '../src/middleware/sanitize.js';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';
import enrollmentRoutes from '../src/routes/enrollment.routes.js';
import adminRoutes from '../src/routes/admin.routes.js';

import User from '../src/models/User.js';
import Roadmap from '../src/models/Roadmap.js';
import StudentProfile from '../src/models/StudentProfile.js';
import TeacherProfile from '../src/models/TeacherProfile.js';
import TeacherAvailability from '../src/models/TeacherAvailability.js';
import TeacherReview from '../src/models/TeacherReview.js';
import TeacherDemoBooking from '../src/models/TeacherDemoBooking.js';
import StudentTeacherEnrollment from '../src/models/StudentTeacherEnrollment.js';
import TeacherSubjectWaitlist from '../src/models/TeacherSubjectWaitlist.js';
import TeacherStudentAssignment from '../src/models/TeacherStudentAssignment.js';
import StudentContactPermission from '../src/models/StudentContactPermission.js';
import AdminAuditLog from '../src/models/AdminAuditLog.js';

import {
  resolveCurrentRoadmapStage,
  isStageClassCompatible,
  scoreTeacherForStageSubject,
  assertValidStatusTransition,
} from '../src/controllers/enrollment.controller.js';

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(sanitizeInput);
  app.use('/api/v1', enrollmentRoutes, adminRoutes);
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

test('Phase 5 helpers: stage resolution, future-stage incompatibility guard, 10-factor scoring, and transitions', () => {
  const roadmap = {
    stages: [
      { stageIndex: 1, title: 'Class 11-12 NEET Prep', status: 'in_progress', subjects: [{ name: 'Physics', topics: ['Mechanics'] }] },
      { stageIndex: 2, title: 'MBBS Clinical Years', status: 'pending', subjects: [{ name: 'Pharmacology', topics: ['Drugs'] }] },
    ],
    goalInput: { targetExams: ['NEET-UG'], learningMode: 'online', preferredLanguage: 'en' },
  };
  const { currentStage, futureStages } = resolveCurrentRoadmapStage(roadmap);
  assert.equal(currentStage.stageIndex, 1);
  assert.equal(futureStages.length, 1);

  assert.equal(
    isStageClassCompatible('11th', [{ subjectName: 'Anatomy', targetClasses: ['MBBS Year 1'], targetExams: ['MBBS'] }], 'Anatomy'),
    false
  );
  assert.equal(
    isStageClassCompatible('11th', [{ subjectName: 'Physics', targetClasses: ['11th', '12th'], targetExams: ['NEET-UG'] }], 'Physics'),
    true
  );

  const scored = scoreTeacherForStageSubject({
    teacher: {
      _id: new mongoose.Types.ObjectId(),
      displayName: 'Prof. Iyer',
      highestQualification: 'M.Sc Physics',
      yearsOfExperience: 6,
      subjects: [{ subjectName: 'Physics', chapters: ['Mechanics', 'Optics'], targetClasses: ['11th', '12th'], targetExams: ['NEET-UG'] }],
      teachingModes: ['online'],
      languages: ['English', 'Hindi'],
      isVerified: true,
      verificationStatus: 'verified',
      accountStatus: 'active',
      reviewCount: 4,
      ratingAverage: 4.8,
    },
    availability: { isAcceptingStudents: true, weeklySlots: [{ day: 'Monday', startTime: '17:00', endTime: '18:00' }] },
    stageSubject: { name: 'Physics', topics: ['Mechanics'] },
    roadmap,
    profile: { educationLevel: '11th', preferredLanguage: 'en', learningModePreference: 'online' },
  });
  assert.ok(scored.matchScore >= 85);
  assert.equal(scored.isEstimate, true);
  assert.match(scored.disclaimer, /does not guarantee/i);
  assert.ok(scored.matchReasons.length >= 4);

  assert.throws(() => assertValidStatusTransition('REJECTED', 'ACCEPTED', 'teacher'), /Invalid status transition/);
  assert.throws(() => assertValidStatusTransition('PENDING', 'ACCEPTED', 'student'), /Invalid status transition/);
});

test('Phase 5 Integration: Stage Matching, Waitlist Shortage, Approval Lifecycle & Admin Monitoring', async (t) => {
  const studentId = new mongoose.Types.ObjectId();
  const teacherAId = new mongoose.Types.ObjectId();
  const teacherBId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const teacherAProfileId = new mongoose.Types.ObjectId();
  const unverifiedTeacherProfileId = new mongoose.Types.ObjectId();
  const mbbsOnlyTeacherProfileId = new mongoose.Types.ObjectId();

  const studentToken = makeToken(studentId);
  const teacherAToken = makeToken(teacherAId);
  const teacherBToken = makeToken(teacherBId);
  const adminToken = makeToken(adminId);

  const demoBookings = [];
  const enrollments = [];
  const waitlist = [];
  const assignments = [];
  const permissions = [];
  const reviews = [];

  const verifiedPhysicsTeacher = {
    _id: teacherAProfileId,
    user: teacherAId,
    displayName: 'Prof. Sharma',
    highestQualification: 'M.Sc Physics',
    yearsOfExperience: 7,
    subjects: [{ subjectName: 'Physics', chapters: ['Mechanics'], targetClasses: ['11th', '12th'], targetExams: ['NEET-UG'] }],
    teachingModes: ['online'],
    languages: ['English'],
    isVerified: true,
    verificationStatus: 'verified',
    accountStatus: 'active',
    ratingAverage: 0,
    reviewCount: 0,
  };

  const mbbsOnlyTeacher = {
    _id: mbbsOnlyTeacherProfileId,
    user: new mongoose.Types.ObjectId(),
    displayName: 'Dr. Future MBBS Faculty',
    highestQualification: 'MD Pharmacology',
    yearsOfExperience: 9,
    subjects: [{ subjectName: 'Physics', targetClasses: ['MBBS'], targetExams: ['MBBS'] }],
    teachingModes: ['online'],
    languages: ['English'],
    isVerified: true,
    verificationStatus: 'verified',
    accountStatus: 'active',
  };

  const unverifiedTeacher = {
    _id: unverifiedTeacherProfileId,
    user: teacherBId,
    displayName: 'Unverified Physics Teacher',
    subjects: [{ subjectName: 'Physics', targetClasses: ['11th'], targetExams: ['NEET-UG'] }],
    isVerified: false,
    verificationStatus: 'pending_review',
    accountStatus: 'active',
  };

  const studentRoadmap = {
    _id: new mongoose.Types.ObjectId(),
    student: studentId,
    goalInput: { desiredCareer: 'Doctor', targetExams: ['NEET-UG'], learningMode: 'online', preferredLanguage: 'en' },
    userProfile: { educationLevel: '11th' },
    stages: [
      {
        stageIndex: 1,
        title: 'Foundations & NEET Prep',
        status: 'in_progress',
        subjects: [
          { name: 'Physics', topics: ['Mechanics'] },
          { name: 'Sanskrit Optional', topics: ['Grammar'] },
        ],
      },
      {
        stageIndex: 2,
        title: 'MBBS Clinical Training',
        status: 'pending',
        subjects: [{ name: 'Pharmacology', topics: ['Clinical Drugs'] }],
      },
    ],
  };

  t.mock.method(User, 'findById', (id) => {
    const map = {
      [String(studentId)]: { _id: studentId, role: 'student', isActive: true, name: 'Riya', parent: null },
      [String(teacherAId)]: { _id: teacherAId, role: 'teacher', isActive: true, name: 'Prof. Sharma' },
      [String(teacherBId)]: { _id: teacherBId, role: 'teacher', isActive: true, name: 'Teacher B' },
      [String(adminId)]: { _id: adminId, role: 'admin', isActive: true, name: 'Super Admin', email: 'admin@meraraasta.in' },
    };
    const found = map[String(id)] || null;
    const p = Promise.resolve(found);
    p.select = async () => found;
    return p;
  });

  t.mock.method(Roadmap, 'findOne', async () => studentRoadmap);
  t.mock.method(StudentProfile, 'findOne', async () => ({
    user: studentId,
    educationLevel: '11th',
    ageRange: '16-18',
    learningModePreference: 'online',
    preferredLanguage: 'en',
    location: { state: 'UP', district: 'Kanpur' },
  }));

  t.mock.method(TeacherProfile, 'find', async (filter = {}) => {
    const all = [verifiedPhysicsTeacher, mbbsOnlyTeacher, unverifiedTeacher];
    return all.filter((tp) => {
      if (filter.isVerified === true && !tp.isVerified) return false;
      if (filter.verificationStatus && tp.verificationStatus !== filter.verificationStatus) return false;
      if (filter.accountStatus && tp.accountStatus !== filter.accountStatus) return false;
      return true;
    });
  });

  t.mock.method(TeacherProfile, 'findById', async (id) => {
    if (String(id) === String(teacherAProfileId)) return verifiedPhysicsTeacher;
    if (String(id) === String(unverifiedTeacherProfileId)) return unverifiedTeacher;
    return null;
  });

  t.mock.method(TeacherProfile, 'updateOne', async (_q, update) => {
    if (update?.$set) Object.assign(verifiedPhysicsTeacher, update.$set);
    return { acknowledged: true };
  });

  t.mock.method(TeacherAvailability, 'find', async () => [
    { teacherProfile: teacherAProfileId, isAcceptingStudents: true, weeklySlots: [{ day: 'Monday', startTime: '17:00', endTime: '18:00' }] },
  ]);

  t.mock.method(TeacherSubjectWaitlist, 'find', (filter = {}) => {
    const res = waitlist.filter((w) => (!filter.status || w.status === filter.status) && (!filter.student || String(w.student) === String(filter.student)));
    const p = Promise.resolve(res);
    p.populate = function () { return this; };
    p.sort = function () { return this; };
    p.limit = async () => res;
    return p;
  });
  t.mock.method(TeacherSubjectWaitlist, 'findOne', async ({ student, subject, status }) =>
    waitlist.find((w) => String(w.student) === String(student) && w.subject === subject && w.status === status) || null
  );
  t.mock.method(TeacherSubjectWaitlist, 'create', async (doc) => {
    const entry = { _id: new mongoose.Types.ObjectId(), ...doc, save: async function () { return this; } };
    waitlist.push(entry);
    return entry;
  });

  t.mock.method(TeacherDemoBooking, 'create', async (doc) => {
    const b = { _id: new mongoose.Types.ObjectId(), ...doc, save: async function () { return this; } };
    demoBookings.push(b);
    return b;
  });
  t.mock.method(TeacherDemoBooking, 'find', (filter = {}) => {
    const res = demoBookings.filter((b) => !filter.status || b.status === filter.status);
    return {
      populate() { return this; },
      sort() { return this; },
      limit: async () => res,
    };
  });
  t.mock.method(TeacherDemoBooking, 'findById', async (id) =>
    demoBookings.find((b) => String(b._id) === String(id)) || null
  );

  t.mock.method(StudentTeacherEnrollment, 'findOne', async (filter = {}) => {
    return (
      enrollments.find((e) => {
        if (filter.student && String(e.student) !== String(filter.student)) return false;
        if (filter.teacherProfile && String(e.teacherProfile) !== String(filter.teacherProfile)) return false;
        if (filter.subject && e.subject !== filter.subject) return false;
        if (filter.status?.$in && !filter.status.$in.includes(e.status)) return false;
        return true;
      }) || null
    );
  });
  t.mock.method(StudentTeacherEnrollment, 'create', async (doc) => {
    const e = { _id: new mongoose.Types.ObjectId(), ...doc, save: async function () { return this; } };
    enrollments.push(e);
    return e;
  });
  t.mock.method(StudentTeacherEnrollment, 'find', (filter = {}) => {
    const res = enrollments.filter((e) => !filter.status || e.status === filter.status);
    return {
      populate() { return this; },
      sort() { return this; },
      limit: async () => res,
    };
  });
  t.mock.method(StudentTeacherEnrollment, 'findById', async (id) =>
    enrollments.find((e) => String(e._id) === String(id)) || null
  );

  t.mock.method(TeacherStudentAssignment, 'create', async (doc) => {
    const a = { _id: new mongoose.Types.ObjectId(), ...doc };
    assignments.push(a);
    return a;
  });
  t.mock.method(StudentContactPermission, 'findOneAndUpdate', async (_q, update) => {
    const p = { _id: new mongoose.Types.ObjectId(), ...(update.$setOnInsert || {}) };
    permissions.push(p);
    return p;
  });

  t.mock.method(TeacherReview, 'findOneAndUpdate', async (_q, update) => {
    const r = { _id: new mongoose.Types.ObjectId(), ...(update.$set || {}) };
    reviews.push(r);
    return r;
  });
  t.mock.method(TeacherReview, 'find', async () => reviews);
  t.mock.method(AdminAuditLog, 'create', async (d) => d);

  await withServer(async (baseUrl) => {
    // 1. Stage matching only includes Stage 1 subjects, excludes unverified & future-stage MBBS teachers, shows shortage message
    const matchRes = await reqJson(`${baseUrl}/roadmap/recommended-teachers`, { token: studentToken });
    assert.equal(matchRes.status, 200);
    assert.equal(matchRes.json.data.currentStage.stageIndex, 1);
    assert.equal(matchRes.json.data.excludedFutureStagesCount, 1);
    const physicsMatch = matchRes.json.data.subjectMatches.find((s) => s.subject === 'Physics');
    assert.equal(physicsMatch.teachers.length, 1);
    assert.equal(physicsMatch.teachers[0].teacher.displayName, 'Prof. Sharma');
    assert.equal(physicsMatch.teachers[0].isEstimate, true);

    const sanskritMatch = matchRes.json.data.subjectMatches.find((s) => s.subject === 'Sanskrit Optional');
    assert.equal(sanskritMatch.teachers.length, 0);
    assert.equal(sanskritMatch.shortageMessage, 'No verified teacher currently available for this subject');
    assert.equal(sanskritMatch.waitlistAvailable, true);

    // 2. Join waitlist for unavailable subject
    const waitRes = await reqJson(`${baseUrl}/enrollments/waitlist`, {
      method: 'POST',
      token: studentToken,
      body: { subject: 'Sanskrit Optional', stageIndex: 1 },
    });
    assert.equal(waitRes.status, 201);

    // 3. Cannot book/enroll with unverified teacher OR self-approve status
    const unverifiedDemo = await reqJson(`${baseUrl}/enrollments/demo-bookings`, {
      method: 'POST',
      token: studentToken,
      body: { teacherProfileId: String(unverifiedTeacherProfileId), subject: 'Physics' },
    });
    assert.equal(unverifiedDemo.status, 400);

    const selfApproveEnroll = await reqJson(`${baseUrl}/enrollments`, {
      method: 'POST',
      token: studentToken,
      body: { teacherProfileId: String(teacherAProfileId), subject: 'Physics', status: 'ACCEPTED' },
    });
    assert.equal(selfApproveEnroll.status, 400);

    // 4. Demo booking starts PENDING -> Teacher accepts -> marks COMPLETED
    const demoRes = await reqJson(`${baseUrl}/enrollments/demo-bookings`, {
      method: 'POST',
      token: studentToken,
      body: { teacherProfileId: String(teacherAProfileId), subject: 'Physics', studentNote: 'Prefer 5 PM' },
    });
    assert.equal(demoRes.status, 201);
    assert.equal(demoRes.json.data.demoBooking.status, 'PENDING');
    const demoId = demoRes.json.data.demoBooking._id;

    const acceptDemo = await reqJson(`${baseUrl}/teacher/demo-bookings/${demoId}/respond`, {
      method: 'PATCH',
      token: teacherAToken,
      body: { status: 'ACCEPTED', note: 'Confirmed for 5 PM Monday' },
    });
    assert.equal(acceptDemo.status, 200);
    assert.equal(acceptDemo.json.data.demoBooking.status, 'ACCEPTED');

    const completeDemo = await reqJson(`${baseUrl}/teacher/demo-bookings/${demoId}/respond`, {
      method: 'PATCH',
      token: teacherAToken,
      body: { status: 'COMPLETED' },
    });
    assert.equal(completeDemo.status, 200);
    assert.equal(completeDemo.json.data.demoBooking.status, 'COMPLETED');

    // 5. Enrollment starts PENDING -> unowned teacher blocked (403) -> cannot review before acceptance -> Teacher approves -> Assignment & masked permission created!
    const enrRes = await reqJson(`${baseUrl}/enrollments`, {
      method: 'POST',
      token: studentToken,
      body: { teacherProfileId: String(teacherAProfileId), subject: 'Physics' },
    });
    assert.equal(enrRes.status, 201);
    assert.equal(enrRes.json.data.enrollment.status, 'PENDING');
    const enrId = enrRes.json.data.enrollment._id;

    const unownedRespond = await reqJson(`${baseUrl}/teacher/enrollments/${enrId}/respond`, {
      method: 'PATCH',
      token: teacherBToken,
      body: { status: 'ACCEPTED' },
    });
    assert.equal(unownedRespond.status, 403);

    const earlyReview = await reqJson(`${baseUrl}/teachers/${teacherAProfileId}/reviews`, {
      method: 'POST',
      token: studentToken,
      body: { rating: 5, comment: 'Too early' },
    });
    assert.equal(earlyReview.status, 403);

    const approveEnr = await reqJson(`${baseUrl}/teacher/enrollments/${enrId}/respond`, {
      method: 'PATCH',
      token: teacherAToken,
      body: { status: 'ACCEPTED', note: 'Welcome to Physics batch' },
    });
    assert.equal(approveEnr.status, 200);
    assert.equal(approveEnr.json.data.enrollment.status, 'ACCEPTED');
    assert.equal(assignments.length, 1);
    assert.equal(assignments[0].isMinor, true);
    assert.equal(assignments[0].guardianConsentStatus, 'pending');
    assert.equal(permissions[0].studentPhoneRevealAllowed, false);

    // 6. Cannot transition ACCEPTED -> REJECTED directly (400)
    const badTransition = await reqJson(`${baseUrl}/teacher/enrollments/${enrId}/respond`, {
      method: 'PATCH',
      token: teacherAToken,
      body: { status: 'REJECTED', note: 'Invalid reverse' },
    });
    assert.equal(badTransition.status, 400);

    // 7. Verified review now succeeds and updates TeacherProfile ratingAverage
    const revRes = await reqJson(`${baseUrl}/teachers/${teacherAProfileId}/reviews`, {
      method: 'POST',
      token: studentToken,
      body: { rating: 5, comment: 'Clear explanations' },
    });
    assert.equal(revRes.status, 201);
    assert.equal(revRes.json.data.ratingAverage, 5);

    // 8. Admin monitoring endpoints work & reject non-admin (403)
    const studentAdminShortages = await reqJson(`${baseUrl}/admin/roadmaps/shortages`, { token: studentToken });
    assert.equal(studentAdminShortages.status, 403);

    const adminShortages = await reqJson(`${baseUrl}/admin/roadmaps/shortages`, { token: adminToken });
    assert.equal(adminShortages.status, 200);
    assert.equal(adminShortages.json.data.shortages[0].subject, 'Sanskrit Optional');
    assert.equal(adminShortages.json.data.shortages[0].waitingCount, 1);

    const adminEnrs = await reqJson(`${baseUrl}/admin/enrollments?status=ACCEPTED`, { token: adminToken });
    assert.equal(adminEnrs.status, 200);
    assert.equal(adminEnrs.json.data.enrollments.length, 1);
  });
});
