// seed.js - populates demo users, hostel rules, and a meal menu so the app
// is usable immediately. Run with: npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./db');
const User = require('./models/User');
const HostelRule = require('./models/HostelRule');
const { Meal } = require('./models/Meal');
const Category = require('./models/Category');
const { HostelConfig } = require('./models/HostelConfig');

const users = [
  { name: 'Sanjeev prasad', email: 'sanjeev@hostel.com', password: 'pass123', role: 'student', room_no: 'A-101', phone: '9990001111' },
  { name: 'Luffy sharma', email: 'Luffy@hostel.com', password: 'pass123', role: 'student', room_no: 'A-102', phone: '9990002222' },
  { name: 'Zoro kapoor', email: 'zoro@hostel.com', password: 'pass123', role: 'student', room_no: 'B-201', phone: '9990003333' },
  { name: 'Kilua nair', email: 'kilua@hostel.com', password: 'pass123', role: 'student', room_no: 'B-205', phone: '9990004444' },
  { name: 'Eren Iyer', email: 'eren@hostel.com', password: 'pass123', role: 'student', room_no: 'C-110', phone: '9990005555' },
  { name: 'Warden Rao', email: 'warden@hostel.com', password: 'pass123', role: 'warden' },
  { name: 'Ramesh (Worker)', email: 'worker@hostel.com', password: 'pass123', role: 'worker' },
  { name: 'Suresh (Electrician)', email: 'electrician@hostel.com', password: 'pass123', role: 'electrician' },
  { name: 'Security Desk', email: 'security@hostel.com', password: 'pass123', role: 'security' },
  { name: 'Admin', email: 'admin@hostel.com', password: 'pass123', role: 'admin' },
];

const rules = [
  { topic: 'Curfew / Gate Timing', content: 'The hostel gate closes at 10:30 PM on weekdays and 11:30 PM on weekends. Students entering after curfew must sign the late-entry register at the security desk and may need warden approval.' },
  { topic: 'Visitor Policy', content: 'Visitors are allowed between 10:00 AM and 7:00 PM only. Every visitor must be pre-approved by the warden through the app and will receive a QR entry pass valid only for the approved date.' },
  { topic: 'Laundry', content: 'Laundry slots can be booked in 1-hour windows between 7 AM and 9 PM. Each student can book a maximum of 2 slots per week. Machines must be vacated within 15 minutes of the slot ending.' },
  { topic: 'Mess / Meal Timing', content: 'Breakfast: 7:30-9:30 AM, Lunch: 12:30-2:30 PM, Snacks: 5:00-6:00 PM, Dinner: 8:00-9:30 PM. Students should mark meal attendance a day in advance to reduce food wastage.' },
  { topic: 'Complaint Escalation', content: 'Critical complaints (fire, gas leak, electrical hazard, medical emergency) are auto-escalated to the warden and relevant staff immediately. Normal complaints are expected to be resolved within 48 hours.' },
  { topic: 'Room Maintenance', content: 'Plumbing and electrical complaints should be raised through the Complaints section, not reported verbally. This ensures the complaint is tracked until resolution.' },
  { topic: 'Emergency Procedure', content: 'In case of fire, medical emergency, or security threat, use the Emergency Alert button. This immediately notifies the warden and security desk with your room number and location.' },
  { topic: 'Ragging / Harassment Policy', content: 'The hostel has a strict zero-tolerance policy against ragging and harassment. Incidents can be reported anonymously to the warden and will be escalated to college administration within 24 hours.' },
];

const categories = [
  { name: 'Electrical', assigned_role: 'electrician', keywords: ['electric', 'panel', 'wire', 'switch', 'socket', 'short circuit', 'spark'] },
  { name: 'Plumbing', assigned_role: 'worker', keywords: ['tap', 'pipe', 'leak', 'water', 'drain', 'toilet', 'flush'] },
  { name: 'Cleanliness', assigned_role: 'worker', keywords: ['dirty', 'clean', 'garbage', 'trash', 'dust'] },
  { name: 'WiFi/Internet', assigned_role: 'worker', keywords: ['wifi', 'internet', 'network', 'router'] },
  { name: 'Furniture', assigned_role: 'worker', keywords: ['bed', 'chair', 'table', 'cupboard', 'furniture', 'door', 'window'] },
  { name: 'Security', assigned_role: 'security', keywords: ['theft', 'stolen', 'intruder', 'unsafe', 'harass', 'security'] },
  { name: 'Pest Control', assigned_role: 'worker', keywords: ['cockroach', 'rat', 'mosquito', 'pest', 'insect'] },
  { name: 'Other', assigned_role: 'warden', keywords: [] },
];

async function seed() {
  await connectDB();

  for (const u of users) {
    const existing = await User.findOne({ email: u.email });
    if (existing) continue; // don't overwrite / duplicate on re-run
    const hash = bcrypt.hashSync(u.password, 10);
    await User.create({ ...u, password: hash });
  }

  const ruleCount = await HostelRule.countDocuments();
  if (ruleCount === 0) {
    await HostelRule.insertMany(rules);
  }

  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    await Category.insertMany(categories);
  }

  await HostelConfig.findOneAndUpdate({ key: 'laundry' }, {}, { upsert: true }); // creates with schema defaults if missing

  const today = new Date().toISOString().slice(0, 10);
  const meals = [
    { meal_date: today, meal_type: 'breakfast', menu: 'Poha, Boiled Eggs, Tea/Coffee' },
    { meal_date: today, meal_type: 'lunch', menu: 'Dal, Rice, Roti, Mixed Veg, Curd' },
    { meal_date: today, meal_type: 'snacks', menu: 'Samosa, Tea' },
    { meal_date: today, meal_type: 'dinner', menu: 'Paneer Curry, Roti, Rice, Salad' },
  ];
  for (const m of meals) {
    await Meal.findOneAndUpdate({ meal_date: m.meal_date, meal_type: m.meal_type }, m, { upsert: true });
  }

  console.log('Seed complete. Demo logins (password for all: pass123):');
  users.forEach(u => console.log(`  ${u.role.padEnd(12)} -> ${u.email}`));
  process.exit(0);
}

seed().catch(err => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
