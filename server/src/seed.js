const connectDb = require('./config/db');
const User = require('./models/User');
const Skill = require('./models/Skill');
const Session = require('./models/Session');
const Payment = require('./models/Payment');
const Rating = require('./models/Rating');
const Discount = require('./models/Discount');
const Settings = require('./models/Settings');
const AuditLog = require('./models/AuditLog');

const DEMO_PASSWORD = 'password123';

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run seed in production');
  }

  await Promise.all([
    AuditLog.deleteMany({}),
    Settings.deleteMany({}),
    Discount.deleteMany({}),
    Rating.deleteMany({}),
    Payment.deleteMany({}),
    Session.deleteMany({}),
    Skill.deleteMany({}),
    User.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@college.edu',
    passwordHash: DEMO_PASSWORD,
    bio: 'Platform administrator.',
    role: 'admin',
  });

  await Settings.create({
    key: 'global',
    commissionRate: 10,
    newTeacherBoostPercent: 20,
    discountValidDays: 30,
    discountByScore: { 5: 5, 4: 4, 3: 3, 2: 2, 1: 2 },
    platformFeePercent: 100,
    updatedBy: admin._id,
  });

  await AuditLog.create([
    {
      actor: admin._id,
      actorName: admin.name,
      action: 'settings.update',
      entity: 'Settings',
      changes: [{ field: 'commissionRate', from: 8, to: 10 }],
      ip: '127.0.0.1',
    },
    {
      actor: admin._id,
      actorName: admin.name,
      action: 'settings.update',
      entity: 'Settings',
      changes: [{ field: 'newTeacherBoostPercent', from: 15, to: 20 }],
      ip: '127.0.0.1',
    },
    {
      actor: admin._id,
      actorName: admin.name,
      action: 'settings.update',
      entity: 'Settings',
      changes: [{ field: 'platformFeePercent', from: 80, to: 100 }],
      ip: '127.0.0.1',
    },
  ]);

  // 6 students
  const [aarav, priya, kabir, meera, rohan, diya] = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'aarav@college.edu',
      passwordHash: DEMO_PASSWORD,
      bio: 'CS undergrad teaching Python and algorithms.',
      learnTags: ['figma', 'guitar'],
      ratingAvg: 4.5,
      ratingCount: 2,
      sessionsTaught: 2,
    },
    {
      name: 'Priya Nair',
      email: 'priya@college.edu',
      passwordHash: DEMO_PASSWORD,
      bio: 'Design lead helping peers with Figma and UI systems.',
      ratingAvg: 3,
      ratingCount: 1,
      sessionsTaught: 1,
      learnTags: ['python'],
    },
    {
      name: 'Kabir Verma',
      email: 'kabir@college.edu',
      passwordHash: DEMO_PASSWORD,
      bio: 'New teacher offering acoustic guitar and music theory.',
      learnTags: ['python', 'photography'],
      ratingAvg: 0,
      ratingCount: 0,
      sessionsTaught: 0,
    },
    {
      name: 'Meera Iyer',
      email: 'meera@college.edu',
      passwordHash: DEMO_PASSWORD,
      bio: 'New teacher for linear algebra and calculus.',
      learnTags: ['figma'],
      ratingAvg: 0,
      ratingCount: 0,
      sessionsTaught: 0,
    },
    {
      name: 'Rohan Das',
      email: 'rohan@college.edu',
      passwordHash: DEMO_PASSWORD,
      bio: 'Demo learner exploring programming, design, and music.',
      learnTags: ['python', 'figma', 'guitar'],
      ratingAvg: 0,
      ratingCount: 0,
      sessionsTaught: 0,
    },
    {
      name: 'Diya Patel',
      email: 'diya@college.edu',
      passwordHash: DEMO_PASSWORD,
      bio: 'First-year student.',
      learnTags: [],
      ratingAvg: 0,
      ratingCount: 0,
      sessionsTaught: 0,
    },
  ]);

  // 8 skills (7 active, 1 inactive)
  const [pySkill, dsaSkill, figmaSkill, uiSkill, guitarSkill, mathSkill, photoSkill, oldSkill] =
    await Skill.create([
      {
        owner: aarav._id,
        name: 'Python basics',
        category: 'Programming',
        description: 'Variables, loops, functions, and problem solving.',
        level: 'beginner',
        basePrice: 20000,
        durationMinutes: 60,
        isActive: true,
      },
      {
        owner: aarav._id,
        name: 'Data structures in C++',
        category: 'Programming',
        description: 'Trees, graphs, and interview prep.',
        level: 'intermediate',
        basePrice: 30000,
        durationMinutes: 90,
        isActive: true,
      },
      {
        owner: priya._id,
        name: 'Figma prototyping',
        category: 'Design',
        description: 'Components, auto-layout, and interactive flows.',
        level: 'beginner',
        basePrice: 25000,
        durationMinutes: 60,
        isActive: true,
      },
      {
        owner: priya._id,
        name: 'UI systems',
        category: 'Design',
        description: 'Design tokens and typography.',
        level: 'advanced',
        basePrice: 40000,
        durationMinutes: 90,
        isActive: true,
      },
      {
        owner: kabir._id,
        name: 'Acoustic guitar',
        category: 'Music',
        description: 'Chords, strumming patterns, and first songs.',
        level: 'beginner',
        basePrice: 20000,
        durationMinutes: 60,
        isActive: true,
      },
      {
        owner: meera._id,
        name: 'Linear algebra',
        category: 'Maths',
        description: 'Matrices, eigenvalues, and exam prep.',
        level: 'intermediate',
        basePrice: 15000,
        durationMinutes: 60,
        isActive: true,
      },
      {
        owner: kabir._id,
        name: 'Portrait photography',
        category: 'Photography',
        description: 'Natural light framing and editing.',
        level: 'beginner',
        basePrice: 10000,
        durationMinutes: 60,
        isActive: true,
      },
      {
        owner: aarav._id,
        name: 'Legacy PHP',
        category: 'Programming',
        description: 'Deactivated listing.',
        level: 'beginner',
        basePrice: 12000,
        durationMinutes: 60,
        isActive: false,
      },
    ]);

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  // Sessions in every status
  const [pendingSession, confirmed1, confirmed2, completed1, completed2, cancelledSession, expiredSession] =
    await Session.create([
      {
        teacher: kabir._id,
        learner: rohan._id,
        skill: guitarSkill._id,
        scheduledAt: new Date(now + 3 * day),
        durationMinutes: 60,
        status: 'pending_payment',
        basePrice: 20000,
        boostApplied: 4000,
        slotHeld: true,
      },
      {
        teacher: aarav._id,
        learner: rohan._id,
        skill: pySkill._id,
        scheduledAt: new Date(now + 4 * day),
        durationMinutes: 60,
        status: 'confirmed',
        basePrice: 20000,
        boostApplied: 0,
        amountPaid: 20000,
        slotHeld: true,
      },
      {
        teacher: meera._id,
        learner: rohan._id,
        skill: mathSkill._id,
        scheduledAt: new Date(now + 5 * day),
        durationMinutes: 60,
        status: 'confirmed',
        basePrice: 15000,
        boostApplied: 3000,
        amountPaid: 12000,
        slotHeld: true,
      },
      {
        teacher: aarav._id,
        learner: rohan._id,
        skill: dsaSkill._id,
        scheduledAt: new Date(now - 5 * day),
        durationMinutes: 90,
        status: 'completed',
        learnerAttended: true,
        basePrice: 30000,
        amountPaid: 30000,
        slotHeld: null,
      },
      {
        teacher: priya._id,
        learner: rohan._id,
        skill: figmaSkill._id,
        scheduledAt: new Date(now - 3 * day),
        durationMinutes: 60,
        status: 'completed',
        learnerAttended: true,
        basePrice: 25000,
        amountPaid: 25000,
        slotHeld: null,
      },
      {
        teacher: aarav._id,
        learner: priya._id,
        skill: oldSkill._id,
        scheduledAt: new Date(now + 6 * day),
        durationMinutes: 60,
        status: 'cancelled_by_learner',
        basePrice: 12000,
        amountPaid: 12000,
        refundAmount: 6000,
        cancelledAt: new Date(now - day),
        slotHeld: null,
      },
      {
        teacher: kabir._id,
        learner: priya._id,
        skill: photoSkill._id,
        scheduledAt: new Date(now + 7 * day),
        durationMinutes: 60,
        status: 'expired',
        basePrice: 10000,
        boostApplied: 2000,
        slotHeld: null,
      },
    ]);

  // Payments
  await Payment.create([
    {
      session: confirmed1._id,
      payer: rohan._id,
      amount: 20000,
      orderId: 'order_seed_1',
      paymentId: 'pay_seed_1',
      signatureVerified: true,
      status: 'paid',
      commissionRate: 10,
      commissionAmount: 2000,
      teacherPayout: 18000,
    },
    {
      session: confirmed2._id,
      payer: rohan._id,
      amount: 12000,
      orderId: 'order_seed_2',
      paymentId: 'pay_seed_2',
      signatureVerified: true,
      status: 'paid',
      commissionRate: 0,
      commissionAmount: 0,
      teacherPayout: 12000,
    },
    {
      session: completed1._id,
      payer: rohan._id,
      amount: 30000,
      orderId: 'order_seed_3',
      paymentId: 'pay_seed_3',
      signatureVerified: true,
      status: 'paid',
      commissionRate: 10,
      commissionAmount: 3000,
      teacherPayout: 27000,
    },
    {
      session: completed2._id,
      payer: rohan._id,
      amount: 25000,
      orderId: 'order_seed_4',
      paymentId: 'pay_seed_4',
      signatureVerified: true,
      status: 'paid',
      commissionRate: 10,
      commissionAmount: 2500,
      teacherPayout: 22500,
    },
    {
      session: cancelledSession._id,
      payer: priya._id,
      amount: 12000,
      orderId: 'order_seed_5',
      paymentId: 'pay_seed_5',
      signatureVerified: true,
      status: 'partially_refunded',
      commissionRate: 10,
      commissionAmount: 1200,
      teacherPayout: 0,
      refundAmount: 6000,
    },
  ]);

  // 3 Ratings (5, 4, 3)
  const [r1, r2, r3] = await Rating.create([
    {
      session: completed1._id,
      teacher: aarav._id,
      learner: rohan._id,
      score: 5,
      comment: 'Clear explanation of trees and graphs.',
    },
    {
      session: completed2._id,
      teacher: priya._id,
      learner: rohan._id,
      score: 3,
      comment: 'Good intro to auto-layout.',
    },
    {
      session: pendingSession._id,
      teacher: aarav._id,
      learner: priya._id,
      score: 4,
      comment: 'Very helpful session.',
    },
  ]);

  // 3 Discounts: 1 active (4%), 1 used, 1 expired
  await Discount.create([
    {
      user: rohan._id,
      fromRating: r3._id,
      percent: 4,
      status: 'active',
      expiresAt: new Date(now + 30 * day),
    },
    {
      user: rohan._id,
      fromRating: r1._id,
      percent: 5,
      status: 'used',
      usedOnSession: completed2._id,
      expiresAt: new Date(now + 20 * day),
    },
    {
      user: rohan._id,
      fromRating: r2._id,
      percent: 3,
      status: 'expired',
      expiresAt: new Date(now - 2 * day),
    },
  ]);

  return {
    users: 6,
    skills: 8,
    sessions: 7,
    demoAccounts: [
      { role: 'Demo learner', email: 'rohan@college.edu', password: DEMO_PASSWORD },
      { role: 'Rated teacher', email: 'aarav@college.edu', password: DEMO_PASSWORD },
      { role: 'Rated teacher', email: 'priya@college.edu', password: DEMO_PASSWORD },
      { role: 'New teacher (boost)', email: 'kabir@college.edu', password: DEMO_PASSWORD },
      { role: 'New teacher (boost)', email: 'meera@college.edu', password: DEMO_PASSWORD },
      { role: 'Dormant student', email: 'diya@college.edu', password: DEMO_PASSWORD },
    ],
  };
}

if (require.main === module) {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run seed when NODE_ENV=production');
    process.exit(1);
  }
  if (!process.argv.includes('--yes')) {
    console.warn('WARNING: This will wipe all existing data in the database.');
    console.warn('Re-run with --yes to confirm: npm run seed -- --yes');
    process.exit(1);
  }
  connectDb()
    .then(() => seed())
    .then((summary) => {
      console.log('Seed complete:', {
        users: summary.users,
        skills: summary.skills,
        sessions: summary.sessions,
      });
      console.table(summary.demoAccounts);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seed };
