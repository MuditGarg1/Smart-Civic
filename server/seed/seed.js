require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');

const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');
};

// ─────────────────────────────────────────────
// REAL INDIAN GOVERNMENT DEPARTMENTS
// ─────────────────────────────────────────────
const departments = [
  {
    name: 'Public Works Department',
    code: 'PWD',
    fullName: 'Public Works Department (PWD) — Ministry of Road Transport & Highways',
    description: 'Responsible for construction and maintenance of roads, bridges, public buildings, and other infrastructure. Operates under MoRTH at central level and state PWD at state level.',
    headOffice: 'Transport Bhavan, 1, Parliament Street, New Delhi - 110001',
    contactEmail: 'pwd@gov.in',
    contactPhone: '1800-11-4565',
    categories: ['Road'],
    colorCode: '#F97316',
    icon: '🛣️',
  },
  {
    name: 'Jal Board / Jal Shakti',
    code: 'JALBOARD',
    fullName: 'Delhi Jal Board / State Jal Shakti Department — Ministry of Jal Shakti',
    description: 'Provides water supply and sewage disposal services. Managed at state level by bodies such as Delhi Jal Board, Maharashtra Jeevan Pradhikaran, Chennai Metro Water, BWSSB (Bengaluru), HMWS&SB (Hyderabad), etc.',
    headOffice: 'Varunalaya, Phase-II, Karol Bagh, New Delhi - 110005',
    contactEmail: 'jalboard@gov.in',
    contactPhone: '1916',
    categories: ['Water'],
    colorCode: '#3B82F6',
    icon: '💧',
  },
  {
    name: 'DISCOM / Electricity Department',
    code: 'DISCOM',
    fullName: 'Distribution Company (DISCOM) — Ministry of Power, Govt. of India',
    description: 'Manages electricity distribution and street lighting. Key DISCOMs: BSES Rajdhani, BSES Yamuna, Tata Power Delhi (Delhi); MSEDCL (Maharashtra); BESCOM (Karnataka); TNEB (Tamil Nadu); CESC (Kolkata).',
    headOffice: 'Sewa Bhavan, R.K. Puram, New Delhi - 110066',
    contactEmail: 'discom@gov.in',
    contactPhone: '19123',
    categories: ['Electricity'],
    colorCode: '#EAB308',
    icon: '⚡',
  },
  {
    name: 'Municipal Corporation — Sanitation Wing',
    code: 'SANITATION',
    fullName: 'Municipal Corporation Sanitation & Solid Waste Management Wing — Ministry of Housing & Urban Affairs',
    description: 'Handles solid waste management, garbage collection, sweeping, and sanitation under Swachh Bharat Mission. Municipal corporations: MCD (Delhi), BMC (Mumbai), BBMP (Bengaluru), GHMC (Hyderabad), MCGM, PMC, etc.',
    headOffice: 'Dr. S.P. Mukherjee Civic Centre, Minto Road, New Delhi - 110002',
    contactEmail: 'sanitation@mcd.gov.in',
    contactPhone: '1533',
    categories: ['Sanitation'],
    colorCode: '#22C55E',
    icon: '🗑️',
  },
  {
    name: 'Storm Water Drain Department',
    code: 'DRAINAGE',
    fullName: 'Storm Water Drain & Flood Control Department — Municipal Corporation / PWD',
    description: 'Manages storm water drains, flood control, and waterlogging issues. Operated jointly by municipal corporations and state PWD/irrigation departments. Nodal agency for urban flooding under NDMA guidelines.',
    headOffice: 'Municipal Corporation Headquarters, New Delhi',
    contactEmail: 'drainage@gov.in',
    contactPhone: '1800-11-3399',
    categories: ['Drainage'],
    colorCode: '#6366F1',
    icon: '🌊',
  },
  {
    name: 'Urban Local Body — Infrastructure Wing',
    code: 'INFRASTRUCTURE',
    fullName: 'Urban Local Body (ULB) — Public Infrastructure & Amenities Division',
    description: 'Maintains public infrastructure such as bus stops, public benches, traffic signals, public toilets, and other civic amenities. Operates under Municipal Corporations and Smart Cities Mission.',
    headOffice: 'Ministry of Housing and Urban Affairs, Nirman Bhavan, New Delhi - 110011',
    contactEmail: 'infrastructure@mohua.gov.in',
    contactPhone: '1800-11-8500',
    categories: ['Infrastructure'],
    colorCode: '#8B5CF6',
    icon: '🏗️',
  },
  {
    name: 'Horticulture Department — Parks & Gardens',
    code: 'PARKS',
    fullName: 'Horticulture Department — Parks, Gardens & Open Spaces Division',
    description: 'Maintains public parks, gardens, green belts, and open spaces under municipal and state horticulture departments. Key agencies: Delhi Development Authority (DDA), NDMC, Municipal horticulture wings.',
    headOffice: 'DDA Headquarters, Vikas Sadan, INA, New Delhi - 110023',
    contactEmail: 'parks@dda.gov.in',
    contactPhone: '1800-11-3322',
    categories: ['Parks'],
    colorCode: '#10B981',
    icon: '🌳',
  },
  {
    name: 'Traffic Engineering & Police',
    code: 'TRAFFIC',
    fullName: 'Traffic Engineering Cell & Traffic Police — Ministry of Road Transport & Highways',
    description: 'Manages traffic signal systems, road markings, signboards, and traffic management. Jointly operated by Traffic Police and Traffic Engineering Cells of municipal corporations. NCRB tracks traffic violations nationally.',
    headOffice: 'Police Headquarters, Indraprastha Estate, New Delhi - 110002',
    contactEmail: 'traffic@delhipolice.gov.in',
    contactPhone: '100',
    categories: ['Traffic'],
    colorCode: '#EF4444',
    icon: '🚦',
  },
  {
    name: 'General Civic Grievance Cell',
    code: 'OTHERS',
    fullName: 'Centralized Public Grievance Redress and Monitoring System (CPGRAMS) — Cabinet Secretariat',
    description: 'Handles miscellaneous civic complaints not covered by specific departments. Operates under CPGRAMS, PM Awaas Yojana, and integrated with National Grievance Services Portal (NGSP).',
    headOffice: 'Cabinet Secretariat, Rashtrapati Bhavan, New Delhi - 110004',
    contactEmail: 'cpgrams@gov.in',
    contactPhone: '1800-11-0001',
    categories: ['Others'],
    colorCode: '#6B7280',
    icon: '📋',
  },
];

// ─────────────────────────────────────────────
// COMPLAINT CATEGORIES
// ─────────────────────────────────────────────
const COMPLAINTS_DATA = [
  { category: 'Road', subCategory: 'Pothole', title: 'Large pothole near Connaught Place', severity: 'high', area: 'Connaught Place', city: 'New Delhi', state: 'Delhi', pincode: '110001', lat: 28.6315, lng: 77.2167 },
  { category: 'Road', subCategory: 'Broken Road', title: 'Road completely broken after monsoon', severity: 'critical', area: 'Lajpat Nagar', city: 'New Delhi', state: 'Delhi', pincode: '110024', lat: 28.5672, lng: 77.2431 },
  { category: 'Water', subCategory: 'Water Leakage', title: 'Major pipeline burst on main road', severity: 'critical', area: 'Karol Bagh', city: 'New Delhi', state: 'Delhi', pincode: '110005', lat: 28.6519, lng: 77.1909 },
  { category: 'Sanitation', subCategory: 'Garbage Overflow', title: 'Garbage not collected for 5 days', severity: 'high', area: 'Dwarka Sector 12', city: 'New Delhi', state: 'Delhi', pincode: '110078', lat: 28.5921, lng: 77.0460 },
  { category: 'Electricity', subCategory: 'Broken Street Light', title: '6 street lights not working on main road', severity: 'medium', area: 'Rohini Sector 10', city: 'New Delhi', state: 'Delhi', pincode: '110085', lat: 28.7299, lng: 77.1220 },
  { category: 'Drainage', subCategory: 'Blocked Drain', title: 'Drain completely blocked causing flooding', severity: 'critical', area: 'Patel Nagar', city: 'New Delhi', state: 'Delhi', pincode: '110008', lat: 28.6457, lng: 77.1634 },
  { category: 'Parks', subCategory: 'Broken Equipment', title: 'Children playground equipment broken and unsafe', severity: 'high', area: 'Mayur Vihar Phase 1', city: 'New Delhi', state: 'Delhi', pincode: '110091', lat: 28.6089, lng: 77.2932 },
  { category: 'Infrastructure', subCategory: 'Damaged Bus Stop', title: 'Bus stop shelter completely damaged', severity: 'medium', area: 'Nehru Place', city: 'New Delhi', state: 'Delhi', pincode: '110019', lat: 28.5491, lng: 77.2540 },
  { category: 'Road', subCategory: 'Road Crack', title: 'Multiple cracks on National Highway stretch', severity: 'medium', area: 'NH-48 Mehrauli', city: 'New Delhi', state: 'Delhi', pincode: '110030', lat: 28.5245, lng: 77.1855 },
  { category: 'Water', subCategory: 'Sewage Overflow', title: 'Sewage overflowing onto residential street', severity: 'critical', area: 'Shahdara', city: 'New Delhi', state: 'Delhi', pincode: '110032', lat: 28.6739, lng: 77.2880 },
  { category: 'Sanitation', subCategory: 'Illegal Dumping', title: 'Illegal construction debris dumped on footpath', severity: 'medium', area: 'Janakpuri', city: 'New Delhi', state: 'Delhi', pincode: '110058', lat: 28.6211, lng: 77.0825 },
  { category: 'Electricity', subCategory: 'Electric Pole Damage', title: 'Electric pole leaning dangerously after storm', severity: 'critical', area: 'Saket', city: 'New Delhi', state: 'Delhi', pincode: '110017', lat: 28.5244, lng: 77.2066 },
  { category: 'Drainage', subCategory: 'Flooding', title: 'Entire colony flooded due to blocked storm drain', severity: 'critical', area: 'Vikaspuri', city: 'New Delhi', state: 'Delhi', pincode: '110018', lat: 28.6388, lng: 77.0703 },
  { category: 'Parks', subCategory: 'Grass Maintenance', title: 'Park grass overgrown, becoming mosquito breeding ground', severity: 'low', area: 'Vasant Kunj', city: 'New Delhi', state: 'Delhi', pincode: '110070', lat: 28.5200, lng: 77.1577 },
  { category: 'Infrastructure', subCategory: 'Broken Traffic Signal', title: 'Traffic signal at busy intersection non-functional', severity: 'critical', area: 'ITO Crossing', city: 'New Delhi', state: 'Delhi', pincode: '110002', lat: 28.6280, lng: 77.2410 },
];

const STATUSES = ['pending', 'assigned_dept', 'assigned_officer', 'inspection', 'wip', 'resolved', 'verified'];

const seedDB = async () => {
  await connectDB();

  console.log('\n🗑️  Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    Complaint.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  console.log('\n🏛️  Seeding Indian Government Departments...');
  const createdDepts = await Department.insertMany(departments);
  const deptMap = {};
  createdDepts.forEach(d => { deptMap[d.code] = d; });
  console.log(`   → ${createdDepts.length} departments created`);

  // ─── USERS ───────────────────────────────────
  console.log('\n👥 Seeding Users...');

  const SEED_PASSWORD = 'Admin@123';

  // Super Admin
  const superAdmin = await User.create({
    name: 'Rajesh Kumar Sharma',
    email: 'admin@smartcivic.in',
    password: SEED_PASSWORD,
    role: 'super_admin',
    phone: '9999000001',
    isActive: true,
    isVerified: true,
  });

  // Department Admins
  const deptAdmins = await User.create([
    { name: 'Priya Subramaniam', email: 'pwd.admin@smartcivic.in', password: SEED_PASSWORD, role: 'dept_admin', department: deptMap['PWD']._id, phone: '9999000002', employeeId: 'EMP-PWD-001', isActive: true, isVerified: true },
    { name: 'Mohammed Irfan Khan', email: 'water.admin@smartcivic.in', password: SEED_PASSWORD, role: 'dept_admin', department: deptMap['JALBOARD']._id, phone: '9999000003', employeeId: 'EMP-JAL-001', isActive: true, isVerified: true },
    { name: 'Sunita Verma', email: 'elec.admin@smartcivic.in', password: SEED_PASSWORD, role: 'dept_admin', department: deptMap['DISCOM']._id, phone: '9999000004', employeeId: 'EMP-DIS-001', isActive: true, isVerified: true },
    { name: 'Deepak Joshi', email: 'san.admin@smartcivic.in', password: SEED_PASSWORD, role: 'dept_admin', department: deptMap['SANITATION']._id, phone: '9999000005', employeeId: 'EMP-SAN-001', isActive: true, isVerified: true },
    { name: 'Anita Nair', email: 'drain.admin@smartcivic.in', password: SEED_PASSWORD, role: 'dept_admin', department: deptMap['DRAINAGE']._id, phone: '9999000006', employeeId: 'EMP-DRN-001', isActive: true, isVerified: true },
  ]);

  // Officers
  const officers = await User.create([
    { name: 'Amit Yadav', email: 'officer1@smartcivic.in', password: SEED_PASSWORD, role: 'officer', department: deptMap['PWD']._id, phone: '9888000001', employeeId: 'OFF-PWD-001', isActive: true, isVerified: true, avgRating: 4.2, totalRatings: 18 },
    { name: 'Ravi Shankar', email: 'officer2@smartcivic.in', password: SEED_PASSWORD, role: 'officer', department: deptMap['PWD']._id, phone: '9888000002', employeeId: 'OFF-PWD-002', isActive: true, isVerified: true, avgRating: 3.8, totalRatings: 12 },
    { name: 'Pooja Mehta', email: 'officer3@smartcivic.in', password: SEED_PASSWORD, role: 'officer', department: deptMap['JALBOARD']._id, phone: '9888000003', employeeId: 'OFF-JAL-001', isActive: true, isVerified: true, avgRating: 4.5, totalRatings: 22 },
    { name: 'Sanjay Gupta', email: 'officer4@smartcivic.in', password: SEED_PASSWORD, role: 'officer', department: deptMap['DISCOM']._id, phone: '9888000004', employeeId: 'OFF-DIS-001', isActive: true, isVerified: true, avgRating: 3.9, totalRatings: 15 },
    { name: 'Kavitha Reddy', email: 'officer5@smartcivic.in', password: SEED_PASSWORD, role: 'officer', department: deptMap['SANITATION']._id, phone: '9888000005', employeeId: 'OFF-SAN-001', isActive: true, isVerified: true, avgRating: 4.7, totalRatings: 30 },
    { name: 'Suresh Patel', email: 'officer6@smartcivic.in', password: SEED_PASSWORD, role: 'officer', department: deptMap['DRAINAGE']._id, phone: '9888000006', employeeId: 'OFF-DRN-001', isActive: true, isVerified: true, avgRating: 4.1, totalRatings: 20 },
  ]);

  // Citizens
  const citizens = await User.create([
    { name: 'Neha Singh', email: 'citizen@smartcivic.in', password: SEED_PASSWORD, role: 'citizen', phone: '9777000001', isActive: true, address: { city: 'New Delhi', state: 'Delhi', pincode: '110001' } },
    { name: 'Vikram Agarwal', email: 'citizen2@smartcivic.in', password: SEED_PASSWORD, role: 'citizen', phone: '9777000002', isActive: true, address: { city: 'New Delhi', state: 'Delhi', pincode: '110005' } },
    { name: 'Meera Krishnan', email: 'citizen3@smartcivic.in', password: SEED_PASSWORD, role: 'citizen', phone: '9777000003', isActive: true, address: { city: 'New Delhi', state: 'Delhi', pincode: '110024' } },
    { name: 'Arjun Saxena', email: 'citizen4@smartcivic.in', password: SEED_PASSWORD, role: 'citizen', phone: '9777000004', isActive: true, address: { city: 'New Delhi', state: 'Delhi', pincode: '110078' } },
    { name: 'Preethi Sundaram', email: 'citizen5@smartcivic.in', password: SEED_PASSWORD, role: 'citizen', phone: '9777000005', isActive: true, address: { city: 'New Delhi', state: 'Delhi', pincode: '110091' } },
  ]);

  const allCitizens = [...citizens];
  const allOfficers = [...officers];
  console.log(`   → ${1 + deptAdmins.length + allOfficers.length + allCitizens.length} users created`);

  // ─── COMPLAINTS ──────────────────────────────
  console.log('\n📋 Seeding Complaints...');
  const CATEGORY_DEPT = { 'Road': 'PWD', 'Water': 'JALBOARD', 'Electricity': 'DISCOM', 'Sanitation': 'SANITATION', 'Drainage': 'DRAINAGE', 'Infrastructure': 'INFRASTRUCTURE', 'Parks': 'PARKS', 'Traffic': 'TRAFFIC', 'Others': 'OTHERS' };

  const officerByDept = {};
  allOfficers.forEach(o => {
    const deptId = o.department.toString();
    if (!officerByDept[deptId]) officerByDept[deptId] = [];
    officerByDept[deptId].push(o);
  });

  const createdComplaints = [];
  for (let i = 0; i < COMPLAINTS_DATA.length; i++) {
    const c = COMPLAINTS_DATA[i];
    const deptCode = CATEGORY_DEPT[c.category];
    const dept = deptMap[deptCode];
    const citizen = allCitizens[i % allCitizens.length];
    const statusIndex = i % STATUSES.length;
    const status = STATUSES[statusIndex];
    const deptOfficers = officerByDept[dept?._id?.toString()] || [];
    const officer = deptOfficers.length > 0 ? deptOfficers[0] : null;

    const daysAgo = Math.floor(Math.random() * 20) + 1;
    const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

    const timeline = [
      { status: 'pending', message: 'Complaint submitted by citizen', updatedByName: citizen.name, timestamp: createdAt },
    ];
    if (statusIndex >= 1 && dept) timeline.push({ status: 'assigned_dept', message: `Routed to ${dept.fullName}`, updatedByName: 'System', timestamp: new Date(createdAt.getTime() + 15 * 60 * 1000) });
    if (statusIndex >= 2 && officer) timeline.push({ status: 'assigned_officer', message: `Assigned to Officer ${officer.name}`, updatedByName: 'Dept Admin', timestamp: new Date(createdAt.getTime() + 60 * 60 * 1000) });
    if (statusIndex >= 3) timeline.push({ status: 'inspection', message: 'Site inspection completed', updatedByName: officer?.name || 'Officer', timestamp: new Date(createdAt.getTime() + 3 * 60 * 60 * 1000) });
    if (statusIndex >= 4) timeline.push({ status: 'wip', message: 'Repair work started', updatedByName: officer?.name || 'Officer', timestamp: new Date(createdAt.getTime() + 24 * 60 * 60 * 1000) });
    if (statusIndex >= 5) timeline.push({ status: 'resolved', message: 'Issue resolved and site cleaned', updatedByName: officer?.name || 'Officer', timestamp: new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000) });
    if (statusIndex >= 6) timeline.push({ status: 'verified', message: 'Citizen verified resolution (rating: 4/5)', updatedByName: citizen.name, timestamp: new Date(createdAt.getTime() + 3 * 24 * 60 * 60 * 1000) });

    const seq = String(i + 1).padStart(6, '0');
    const complaint = {
      complaintId: `CMP-2026-${seq}`,
      title: c.title,
      description: `Detailed description: ${c.title}. This issue has been reported by residents and requires immediate attention from the concerned department. The problem has been persisting for several days causing inconvenience to the public.`,
      category: c.category,
      subCategory: c.subCategory,
      severity: c.severity,
      priority: c.severity,
      status,
      location: { lat: c.lat, lng: c.lng, address: `${c.area}, ${c.city}`, area: c.area, city: c.city, state: c.state, pincode: c.pincode },
      citizen: citizen._id,
      department: dept?._id,
      assignedOfficer: statusIndex >= 2 ? officer?._id : undefined,
      supportCount: Math.floor(Math.random() * 40) + 1,
      isEscalated: daysAgo > 7 && statusIndex < 4,
      escalationLevel: daysAgo > 15 ? 3 : daysAgo > 7 ? 2 : daysAgo > 3 ? 1 : 0,
      timeline,
      rating: statusIndex >= 6 ? (Math.floor(Math.random() * 2) + 4) : undefined,
      feedback: statusIndex >= 6 ? 'Good work by the department team.' : undefined,
      resolvedAt: statusIndex >= 5 ? new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000) : undefined,
      createdAt,
      updatedAt: createdAt,
    };

    createdComplaints.push(complaint);
  }

  await Complaint.insertMany(createdComplaints);

  // Update dept stats
  for (const dept of createdDepts) {
    const total = await Complaint.countDocuments({ department: dept._id });
    const pending = await Complaint.countDocuments({ department: dept._id, status: { $in: ['pending', 'assigned_dept', 'assigned_officer'] } });
    const resolved = await Complaint.countDocuments({ department: dept._id, status: { $in: ['resolved', 'verified'] } });
    await Department.findByIdAndUpdate(dept._id, {
      'stats.totalComplaints': total,
      'stats.pending': pending,
      'stats.resolved': resolved,
    });
  }

  console.log(`   → ${createdComplaints.length} complaints seeded`);

  // ─── SUMMARY ─────────────────────────────────
  console.log('\n✅ Database seeding complete!\n');
  console.log('┌─────────────────────────────────────────────────┐');
  console.log('│              DEMO LOGIN CREDENTIALS              │');
  console.log('├───────────────────┬──────────────────────────────┤');
  console.log('│ Role              │ Email / Password             │');
  console.log('├───────────────────┼──────────────────────────────┤');
  console.log('│ Super Admin       │ admin@smartcivic.in          │');
  console.log('│ Dept Admin (PWD)  │ pwd.admin@smartcivic.in      │');
  console.log('│ Dept Admin (Water)│ water.admin@smartcivic.in    │');
  console.log('│ Dept Admin (Elec) │ elec.admin@smartcivic.in     │');
  console.log('│ Officer           │ officer1@smartcivic.in       │');
  console.log('│ Citizen           │ citizen@smartcivic.in        │');
  console.log('├───────────────────┴──────────────────────────────┤');
  console.log('│ All passwords: Admin@123                         │');
  console.log('└─────────────────────────────────────────────────┘\n');

  await mongoose.disconnect();
  process.exit(0);
};

seedDB().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
