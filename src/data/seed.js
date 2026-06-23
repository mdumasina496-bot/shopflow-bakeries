import { KEYS, save, load, daysFromNow, daysAgo, today } from './storage.js'

const SEED_USERS = [
  { id: 'u1',  username: 'owner',   password: '1234', name: 'Sipho Dlamini',    role: 'owner',         active: true },
  { id: 'u2',  username: 'finance', password: '1234', name: 'Naledi Mokoena',   role: 'finance',       active: true },
  { id: 'u3',  username: 'prod',    password: '1234', name: 'Thabo Nkosi',      role: 'production',    active: true },
  { id: 'u4',  username: 'driver',  password: '1234', name: 'Bongani Zulu',     role: 'driver',        active: true, truckId: 'tr1' },
  { id: 'u5',  username: 'shop',    password: '1234', name: 'Zanele Khumalo',   role: 'shop_manager',  active: true, outletId: 'o1' },
  { id: 'u6',  username: 'cash1',   password: '5678', name: 'Thandeka Dube',    role: 'cashier',       active: true, outletId: 'o1' },
  { id: 'u7',  username: 'cash2',   password: '5678', name: 'Lerato Sithole',   role: 'cashier',       active: true, outletId: 'o2' },
  { id: 'u8',  username: 'cash3',   password: '5678', name: 'Mpho Mokoena',     role: 'cashier',       active: true, outletId: 'o0' },
]

const SEED_TILLS = [
  { id: 'till0', name: 'Till 1 — Main Bakery',    outletId: 'o0', number: 1, active: true },
  { id: 'till1', name: 'Till 1 — Soweto Shop',    outletId: 'o1', number: 1, active: true },
  { id: 'till2', name: 'Till 2 — Soweto Shop',    outletId: 'o1', number: 2, active: true },
  { id: 'till3', name: 'Till 1 — Sandton Shop',   outletId: 'o2', number: 1, active: true },
  { id: 'till4', name: 'Till 1 — Alexandra Shop', outletId: 'o3', number: 1, active: true },
  { id: 'till5', name: 'Till 1 — Tembisa Shop',   outletId: 'o4', number: 1, active: true },
]

const SEED_SHIFTS = [
  { id: 'sh1', name: 'Morning',   startTime: '06:00', endTime: '14:00', active: true },
  { id: 'sh2', name: 'Afternoon', startTime: '14:00', endTime: '22:00', active: true },
  { id: 'sh3', name: 'Full Day',  startTime: '07:00', endTime: '17:00', active: true },
]

const SEED_OUTLETS = [
  { id: 'o0',  name: 'Bakery Central (Main)',  address: '12 Industry Rd, Johannesburg',  type: 'bakery',  active: true },
  { id: 'o1',  name: 'Shop 1 — Soweto',        address: '45 Vilakazi St, Soweto',        type: 'retail',  active: true },
  { id: 'o2',  name: 'Shop 2 — Sandton',       address: '8 Rivonia Rd, Sandton',         type: 'retail',  active: true },
  { id: 'o3',  name: 'Shop 3 — Alexandra',     address: '22 London Rd, Alexandra',       type: 'retail',  active: true },
  { id: 'o4',  name: 'Shop 4 — Tembisa',       address: '5 Main St, Tembisa',            type: 'retail',  active: true },
  { id: 'o5',  name: 'Shop 5 — Katlehong',     address: '17 Freedom St, Katlehong',      type: 'retail',  active: true },
  { id: 'o6',  name: 'Shop 6 — Midrand',       address: '3 Grand Central Blvd, Midrand', type: 'retail',  active: true },
  { id: 'o7',  name: 'Shop 7 — Roodepoort',    address: '90 Ontdekkers Rd, Roodepoort',  type: 'retail',  active: true },
  { id: 'o8',  name: 'Shop 8 — Randburg',      address: '66 Hill St, Randburg',          type: 'retail',  active: true },
  { id: 'o9',  name: 'Shop 9 — Germiston',     address: '14 Queens St, Germiston',       type: 'retail',  active: true },
  { id: 'o10', name: 'Shop 10 — Boksburg',     address: '2 Commissioner St, Boksburg',   type: 'retail',  active: true },
  { id: 'o11', name: 'Shop 11 — Springs',      address: '7 4th Ave, Springs',            type: 'retail',  active: true },
]

const SEED_FLEET = [
  { id: 'tr1',  plate: 'BT-001', make: 'Hino 300',   year: 2019, driver: 'Bongani Zulu',    status: 'active', capacity: 800 },
  { id: 'tr2',  plate: 'BT-002', make: 'Hino 300',   year: 2020, driver: 'Siphamandla Mthembu', status: 'active', capacity: 800 },
  { id: 'tr3',  plate: 'BT-003', make: 'Hino 500',   year: 2018, driver: 'Dumisani Ngcobo', status: 'active', capacity: 1200 },
  { id: 'tr4',  plate: 'BT-004', make: 'Hino 300',   year: 2021, driver: 'Themba Khoza',    status: 'active', capacity: 800 },
  { id: 'tr5',  plate: 'BT-005', make: 'UD Trucks',  year: 2019, driver: 'Nhlanhla Ntuli',  status: 'active', capacity: 1500 },
  { id: 'tr6',  plate: 'BT-006', make: 'Hino 300',   year: 2022, driver: 'Sibusiso Mkhize', status: 'active', capacity: 800 },
  { id: 'tr7',  plate: 'BT-007', make: 'Hino 500',   year: 2020, driver: 'Vusi Shabalala',  status: 'active', capacity: 1200 },
  { id: 'tr8',  plate: 'BT-008', make: 'Hino 300',   year: 2021, driver: 'Tebogo Sithole',  status: 'active', capacity: 800 },
  { id: 'tr9',  plate: 'BT-009', make: 'UD Trucks',  year: 2018, driver: 'Lerato Molefe',   status: 'maintenance', capacity: 1500 },
  { id: 'tr10', plate: 'BT-010', make: 'Hino 300',   year: 2023, driver: 'Mpho Dube',       status: 'active', capacity: 800 },
  { id: 'tr11', plate: 'BT-011', make: 'Hino 500',   year: 2021, driver: 'Lungelo Hadebe',  status: 'active', capacity: 1200 },
  { id: 'tr12', plate: 'BT-012', make: 'Hino 300',   year: 2022, driver: 'Nkosinathi Mthembu', status: 'active', capacity: 800 },
  { id: 'tr13', plate: 'BT-013', make: 'UD Trucks',  year: 2020, driver: 'Sandile Cele',    status: 'active', capacity: 1500 },
]

const SEED_PRODUCTS = [
  { id: 'p1', name: 'White Loaf (Large)',   sku: 'BRD-WL',  category: 'Bread',    costPrice: 8.50,  price: 15.99, vatRate: 0,    active: true,  variants: [{ name: '800g', price: 15.99 }, { name: '1kg', price: 18.99 }] },
  { id: 'p2', name: 'White Loaf (Small)',   sku: 'BRD-WS',  category: 'Bread',    costPrice: 5.20,  price: 9.99,  vatRate: 0,    active: true,  variants: [] },
  { id: 'p3', name: 'Brown Loaf',           sku: 'BRD-BR',  category: 'Bread',    costPrice: 9.10,  price: 16.99, vatRate: 0,    active: true,  variants: [{ name: '800g', price: 16.99 }, { name: '1kg', price: 19.99 }] },
  { id: 'p4', name: 'Buns (6-pack)',        sku: 'BUN-6P',  category: 'Buns',     costPrice: 7.80,  price: 14.50, vatRate: 0,    active: true,  variants: [{ name: '6-pack', price: 14.50 }, { name: '12-pack', price: 26.99 }] },
  { id: 'p5', name: 'Tennis Biscuits',     sku: 'BSC-TN',  category: 'Biscuits', costPrice: 12.40, price: 22.99, vatRate: 0.15, active: true,  variants: [{ name: '250g', price: 22.99 }, { name: '500g', price: 42.99 }] },
  { id: 'p6', name: 'Anise Rusks',         sku: 'RSK-AN',  category: 'Rusks',    costPrice: 18.60, price: 34.99, vatRate: 0.15, active: true,  variants: [{ name: '500g', price: 34.99 }, { name: '1kg', price: 65.99 }] },
]

const SEED_RAW_MATERIALS = [
  { id: 'rm1', name: 'Cake Flour (50kg bag)',    sku: 'RM-FLR', unit: 'bag',  costPerUnit: 285.00, stockQty: 142, minStock: 20, supplier: 'SA Flour Mills',   category: 'Flour' },
  { id: 'rm2', name: 'Brown Bread Flour (50kg)', sku: 'RM-BBF', unit: 'bag',  costPerUnit: 310.00, stockQty: 88,  minStock: 15, supplier: 'SA Flour Mills',   category: 'Flour' },
  { id: 'rm3', name: 'Instant Yeast (500g)',      sku: 'RM-YST', unit: 'pack', costPerUnit: 42.50,  stockQty: 210, minStock: 30, supplier: 'Anchor Yeast',     category: 'Leavening' },
  { id: 'rm4', name: 'Salt (25kg bag)',           sku: 'RM-SLT', unit: 'bag',  costPerUnit: 95.00,  stockQty: 35,  minStock: 5,  supplier: 'Cerebos',          category: 'Seasoning' },
  { id: 'rm5', name: 'Sugar (25kg bag)',          sku: 'RM-SGR', unit: 'bag',  costPerUnit: 520.00, stockQty: 62,  minStock: 8,  supplier: 'Illovo Sugar',     category: 'Sweetener' },
  { id: 'rm6', name: 'Butter (25kg block)',       sku: 'RM-BTR', unit: 'block',costPerUnit: 1250.00,stockQty: 28,  minStock: 4,  supplier: 'Clover SA',        category: 'Dairy' },
  { id: 'rm7', name: 'Eggs (360 tray)',           sku: 'RM-EGG', unit: 'tray', costPerUnit: 620.00, stockQty: 18,  minStock: 3,  supplier: 'Nulaid',           category: 'Dairy' },
  { id: 'rm8', name: 'Milk Powder (25kg)',        sku: 'RM-MLK', unit: 'bag',  costPerUnit: 870.00, stockQty: 44,  minStock: 6,  supplier: 'Nestlé SA',        category: 'Dairy' },
]

const SEED_RECIPES = [
  {
    id: 'rec1',
    name: 'White Loaf',
    productId: 'p1',
    baseQty: 100,
    unit: 'loaves',
    ingredients: [
      { rawMaterialId: 'rm1', qty: 2,   unit: 'bags',  note: '50kg bags' },
      { rawMaterialId: 'rm3', qty: 4,   unit: 'packs', note: '500g packs' },
      { rawMaterialId: 'rm4', qty: 0.3, unit: 'bags',  note: '25kg bags' },
      { rawMaterialId: 'rm5', qty: 0.2, unit: 'bags',  note: '25kg bags' },
    ],
    notes: 'Standard white loaf. Mix 20 min, ferment 45 min, bake 180°C for 35 min.',
    active: true,
  },
  {
    id: 'rec2',
    name: 'Brown Loaf',
    productId: 'p3',
    baseQty: 100,
    unit: 'loaves',
    ingredients: [
      { rawMaterialId: 'rm1', qty: 1,   unit: 'bags' },
      { rawMaterialId: 'rm2', qty: 1,   unit: 'bags' },
      { rawMaterialId: 'rm3', qty: 4,   unit: 'packs' },
      { rawMaterialId: 'rm4', qty: 0.3, unit: 'bags' },
      { rawMaterialId: 'rm8', qty: 0.2, unit: 'bags' },
    ],
    notes: 'Brown loaf blend. Bake 185°C for 38 min.',
    active: true,
  },
  {
    id: 'rec3',
    name: 'Buns (6-pack)',
    productId: 'p4',
    baseQty: 200,
    unit: 'packs',
    ingredients: [
      { rawMaterialId: 'rm1', qty: 3,   unit: 'bags' },
      { rawMaterialId: 'rm3', qty: 6,   unit: 'packs' },
      { rawMaterialId: 'rm4', qty: 0.4, unit: 'bags' },
      { rawMaterialId: 'rm5', qty: 0.5, unit: 'bags' },
      { rawMaterialId: 'rm6', qty: 1,   unit: 'blocks' },
      { rawMaterialId: 'rm7', qty: 1,   unit: 'trays' },
    ],
    notes: 'Enriched bun dough. Bake 190°C for 18 min.',
    active: true,
  },
]

const SEED_LOTS = [
  { id: 'lot1', type: 'raw',      rawMaterialId: 'rm1', lotNumber: 'LOT-FLR-240601', receivedDate: daysAgo(15), expiryDate: daysFromNow(165), qty: 40,  qtyRemaining: 22, supplier: 'SA Flour Mills',  notes: '' },
  { id: 'lot2', type: 'raw',      rawMaterialId: 'rm1', lotNumber: 'LOT-FLR-240610', receivedDate: daysAgo(6),  expiryDate: daysFromNow(174), qty: 60,  qtyRemaining: 60, supplier: 'SA Flour Mills',  notes: '' },
  { id: 'lot3', type: 'raw',      rawMaterialId: 'rm2', lotNumber: 'LOT-BBF-240608', receivedDate: daysAgo(8),  expiryDate: daysFromNow(172), qty: 50,  qtyRemaining: 38, supplier: 'SA Flour Mills',  notes: '' },
  { id: 'lot4', type: 'raw',      rawMaterialId: 'rm3', lotNumber: 'LOT-YST-240605', receivedDate: daysAgo(11), expiryDate: daysFromNow(19),  qty: 100, qtyRemaining: 64, supplier: 'Anchor Yeast',    notes: 'Keep refrigerated' },
  { id: 'lot5', type: 'raw',      rawMaterialId: 'rm3', lotNumber: 'LOT-YST-240612', receivedDate: daysAgo(4),  expiryDate: daysFromNow(56),  qty: 110, qtyRemaining: 110,supplier: 'Anchor Yeast',    notes: '' },
  { id: 'lot6', type: 'finished', productId: 'p1',      lotNumber: 'FG-WL-240615-A', producedDate: daysAgo(1),  expiryDate: daysFromNow(3),  qty: 500, qtyRemaining: 320, batchId: 'bat1', notes: '' },
  { id: 'lot7', type: 'finished', productId: 'p3',      lotNumber: 'FG-BR-240615-B', producedDate: daysAgo(1),  expiryDate: daysFromNow(3),  qty: 300, qtyRemaining: 210, batchId: 'bat2', notes: '' },
  { id: 'lot8', type: 'finished', productId: 'p4',      lotNumber: 'FG-BN-240614-A', producedDate: daysAgo(2),  expiryDate: daysFromNow(2),  qty: 400, qtyRemaining: 185, batchId: 'bat3', notes: '' },
  { id: 'lot9', type: 'raw',      rawMaterialId: 'rm6', lotNumber: 'LOT-BTR-240601', receivedDate: daysAgo(15), expiryDate: daysFromNow(15),  qty: 10,  qtyRemaining: 6,  supplier: 'Clover SA',       notes: 'Refrigerate at 4°C' },
]

const SEED_BATCHES = [
  {
    id: 'bat1', batchNumber: 'BATCH-WL-240615-001', recipeId: 'rec1', productId: 'p1',
    scaleFactor: 5, plannedQty: 500, actualQty: 498, status: 'completed',
    startTime: `${daysAgo(1)}T05:30:00`, endTime: `${daysAgo(1)}T11:45:00`,
    operatorId: 'u3', finishedLotId: 'lot6',
    ingredientsUsed: [
      { rawMaterialId: 'rm1', lotId: 'lot1', qty: 10 },
      { rawMaterialId: 'rm3', lotId: 'lot4', qty: 20 },
      { rawMaterialId: 'rm4', lotId: null,   qty: 1.5 },
    ],
    totalCost: 4285.00, costPerUnit: 8.61, notes: 'Good batch, oven 2 temp slightly low',
  },
  {
    id: 'bat2', batchNumber: 'BATCH-BR-240615-002', recipeId: 'rec2', productId: 'p3',
    scaleFactor: 3, plannedQty: 300, actualQty: 297, status: 'completed',
    startTime: `${daysAgo(1)}T06:00:00`, endTime: `${daysAgo(1)}T12:30:00`,
    operatorId: 'u3', finishedLotId: 'lot7',
    ingredientsUsed: [
      { rawMaterialId: 'rm1', lotId: 'lot1', qty: 3 },
      { rawMaterialId: 'rm2', lotId: 'lot3', qty: 3 },
      { rawMaterialId: 'rm3', lotId: 'lot4', qty: 12 },
    ],
    totalCost: 2970.00, costPerUnit: 10.00, notes: '',
  },
  {
    id: 'bat3', batchNumber: 'BATCH-BN-240614-001', recipeId: 'rec3', productId: 'p4',
    scaleFactor: 2, plannedQty: 400, actualQty: 400, status: 'completed',
    startTime: `${daysAgo(2)}T07:00:00`, endTime: `${daysAgo(2)}T13:00:00`,
    operatorId: 'u3', finishedLotId: 'lot8',
    ingredientsUsed: [
      { rawMaterialId: 'rm1', lotId: 'lot1', qty: 6 },
      { rawMaterialId: 'rm3', lotId: 'lot4', qty: 12 },
      { rawMaterialId: 'rm6', lotId: 'lot9', qty: 2 },
    ],
    totalCost: 3120.00, costPerUnit: 7.80, notes: '',
  },
  {
    id: 'bat4', batchNumber: 'BATCH-WL-240616-001', recipeId: 'rec1', productId: 'p1',
    scaleFactor: 5, plannedQty: 500, actualQty: 0, status: 'in_progress',
    startTime: new Date().toISOString(), endTime: null,
    operatorId: 'u3', finishedLotId: null,
    ingredientsUsed: [],
    totalCost: 0, costPerUnit: 0, notes: '',
  },
]

const SEED_DRIVER_LOADOUTS = [
  {
    id: 'lo1', date: daysAgo(1), truckId: 'tr1', driverId: 'u4', status: 'cashed_up',
    items: [
      { productId: 'p1', lotId: 'lot6', qty: 120, unitPrice: 15.99 },
      { productId: 'p3', lotId: 'lot7', qty: 80,  unitPrice: 16.99 },
      { productId: 'p4', lotId: 'lot8', qty: 60,  unitPrice: 14.50 },
    ],
  },
  {
    id: 'lo2', date: today(), truckId: 'tr1', driverId: 'u4', status: 'out',
    items: [
      { productId: 'p1', lotId: 'lot6', qty: 100, unitPrice: 15.99 },
      { productId: 'p4', lotId: 'lot8', qty: 50,  unitPrice: 14.50 },
    ],
  },
]

const SEED_DRIVER_SALES = [
  {
    id: 'ds1', loadoutId: 'lo1', date: daysAgo(1), truckId: 'tr1', driverId: 'u4',
    sales: [
      { productId: 'p1', qtySold: 105, qtyReturned: 15, unitPrice: 15.99 },
      { productId: 'p3', qtySold: 72,  qtyReturned: 8,  unitPrice: 16.99 },
      { productId: 'p4', qtySold: 58,  qtyReturned: 2,  unitPrice: 14.50 },
    ],
    cashCollected: 3325.87, expectedCash: 3186.34, variance: 139.53, notes: 'Extra R139.53 — overcharge on 2 accounts',
  },
]

const SEED_CASHUPS = [
  {
    id: 'cu1', loadoutId: 'lo1', date: daysAgo(1), truckId: 'tr1', driverId: 'u4',
    totalLoaded: 3848.30, totalSold: 3186.34, totalReturns: 661.96,
    cashCollected: 3325.87, cashExpected: 3186.34, variance: 139.53, status: 'submitted',
    notes: 'Submitted by Bongani Zulu at 16:45',
  },
]

const SEED_CUSTOMERS = [
  { id: 'cust1', name: 'Soweto Spaza Supplies',  contact: '011 934 2211', email: 'soweto@spaza.co.za',  creditLimit: 25000, balance: 8450, type: 'wholesale' },
  { id: 'cust2', name: 'Alex Tuck Shop Network', contact: '011 882 7654', email: 'alex@tucknet.co.za',  creditLimit: 15000, balance: 3200, type: 'wholesale' },
  { id: 'cust3', name: 'Midrand Fresh Foods',    contact: '011 312 0099', email: 'info@midrandfresh.co.za', creditLimit: 50000, balance: 21000, type: 'wholesale' },
  { id: 'cust4', name: 'Springs Corner Deli',    contact: '011 363 5544', email: '',                      creditLimit: 8000,  balance: 0,    type: 'retail' },
]

const SEED_INVOICES = [
  {
    id: 'inv1', invoiceNumber: 'INV-2406-0041', date: daysAgo(5), customerId: 'cust1',
    items: [
      { productId: 'p1', qty: 200, unitPrice: 13.50, description: 'White Loaf Large — wholesale' },
      { productId: 'p3', qty: 150, unitPrice: 14.00, description: 'Brown Loaf — wholesale' },
    ],
    subtotal: 4800.00, vatAmount: 0, total: 4800.00, paid: 0, status: 'partial',
    notes: 'Net 30 days',
  },
  {
    id: 'inv2', invoiceNumber: 'INV-2406-0042', date: daysAgo(3), customerId: 'cust3',
    items: [
      { productId: 'p1', qty: 500, unitPrice: 13.50, description: 'White Loaf Large — wholesale' },
      { productId: 'p4', qty: 300, unitPrice: 12.00, description: 'Buns 6-pack — wholesale' },
    ],
    subtotal: 10350.00, vatAmount: 0, total: 10350.00, paid: 10350.00, status: 'paid',
    notes: 'Paid via EFT',
  },
]

const SEED_ORDERS = [
  {
    id: 'ord1', orderNumber: 'ORD-2406-0088', date: daysAgo(1), customerId: 'cust1', status: 'confirmed',
    items: [
      { productId: 'p1', qty: 200, unitPrice: 13.50 },
      { productId: 'p3', qty: 100, unitPrice: 14.00 },
    ],
    total: 4100.00, deliveryDate: today(), notes: 'Deliver before 07:00',
  },
  {
    id: 'ord2', orderNumber: 'ORD-2406-0089', date: today(), customerId: 'cust2', status: 'pending',
    items: [
      { productId: 'p4', qty: 150, unitPrice: 12.00 },
    ],
    total: 1800.00, deliveryDate: daysFromNow(1), notes: '',
  },
]

const SEED_MAINTENANCE = [
  { id: 'm1', truckId: 'tr1', date: daysAgo(30), type: 'Service',     description: '10,000km service — oil, filters', cost: 3800, odometer: 124500, status: 'done' },
  { id: 'm2', truckId: 'tr9', date: daysAgo(2),  type: 'Repair',      description: 'Gearbox fault — awaiting parts',  cost: 0,    odometer: 88200,  status: 'pending' },
  { id: 'm3', truckId: 'tr3', date: daysAgo(10), type: 'Tyres',       description: 'Front two tyres replaced',       cost: 4200, odometer: 201000, status: 'done' },
  { id: 'm4', truckId: 'tr5', date: daysAgo(5),  type: 'Roadworthy',  description: 'Annual roadworthy certificate',  cost: 850,  odometer: 175000, status: 'done' },
]

const SEED_FUEL = [
  { id: 'f1', truckId: 'tr1',  date: daysAgo(1), litres: 120, costPerLitre: 22.50, total: 2700, odometer: 125100, attendant: 'Bongani Zulu' },
  { id: 'f2', truckId: 'tr2',  date: daysAgo(1), litres: 110, costPerLitre: 22.50, total: 2475, odometer: 98400,  attendant: 'Siphamandla Mthembu' },
  { id: 'f3', truckId: 'tr3',  date: daysAgo(1), litres: 150, costPerLitre: 22.50, total: 3375, odometer: 201200, attendant: 'Dumisani Ngcobo' },
  { id: 'f4', truckId: 'tr4',  date: daysAgo(2), litres: 115, costPerLitre: 22.50, total: 2587.50, odometer: 67800, attendant: 'Themba Khoza' },
]

const SEED_CHECKLISTS = [
  {
    id: 'cl1', name: 'Daily Bakery Cleaning', frequency: 'daily',
    items: [
      { id: 'ci1', label: 'Mixing bowls and dough hooks cleaned and sanitised' },
      { id: 'ci2', label: 'Oven interiors swept and wiped' },
      { id: 'ci3', label: 'Baking trays washed and stacked' },
      { id: 'ci4', label: 'Floors swept and mopped — production area' },
      { id: 'ci5', label: 'Floors swept and mopped — dispatch area' },
      { id: 'ci6', label: 'Cold storage temperature logged' },
      { id: 'ci7', label: 'Waste bins emptied and cleaned' },
    ],
    active: true,
  },
  {
    id: 'cl2', name: 'Truck Load-out Hygiene Check', frequency: 'daily',
    items: [
      { id: 'ci8',  label: 'Truck interior wiped down and sanitised' },
      { id: 'ci9',  label: 'Product trays/crates cleaned before loading' },
      { id: 'ci10', label: 'Driver hands washed / gloves worn' },
      { id: 'ci11', label: 'Temperature of bread checked on loading' },
    ],
    active: true,
  },
  {
    id: 'cl3', name: 'Weekly Deep Clean', frequency: 'weekly',
    items: [
      { id: 'ci12', label: 'Oven elements and heating coils inspected' },
      { id: 'ci13', label: 'Flour silo area vacuumed' },
      { id: 'ci14', label: 'Pest control inspection completed' },
      { id: 'ci15', label: 'Drain covers cleaned' },
      { id: 'ci16', label: 'All food contact surfaces deep sanitised' },
    ],
    active: true,
  },
]

const SEED_CHECKLIST_ENTRIES = [
  {
    id: 'ce1', checklistId: 'cl1', date: daysAgo(1), completedBy: 'Thabo Nkosi',
    results: { ci1: true, ci2: true, ci3: true, ci4: true, ci5: true, ci6: true, ci7: true },
    notes: 'All clear. Cold storage at 3.8°C.', status: 'pass',
  },
  {
    id: 'ce2', checklistId: 'cl2', date: daysAgo(1), completedBy: 'Bongani Zulu',
    results: { ci8: true, ci9: true, ci10: true, ci11: true },
    notes: '', status: 'pass',
  },
  {
    id: 'ce3', checklistId: 'cl1', date: today(), completedBy: 'Thabo Nkosi',
    results: { ci1: true, ci2: true, ci3: false, ci4: true, ci5: true, ci6: true, ci7: true },
    notes: 'Baking trays incomplete — still in washer.', status: 'fail',
  },
]

const SEED_GRV = [
  {
    id: 'grv1', grvNumber: 'GRV-240601-001', date: daysAgo(15), supplierId: 'SA Flour Mills',
    items: [
      { rawMaterialId: 'rm1', qty: 40, unitCost: 285.00, lotNumber: 'LOT-FLR-240601' },
    ],
    total: 11400.00, receivedBy: 'Thabo Nkosi', notes: '',
  },
  {
    id: 'grv2', grvNumber: 'GRV-240605-001', date: daysAgo(11), supplierId: 'Anchor Yeast',
    items: [
      { rawMaterialId: 'rm3', qty: 100, unitCost: 42.50, lotNumber: 'LOT-YST-240605' },
    ],
    total: 4250.00, receivedBy: 'Thabo Nkosi', notes: 'Keep refrigerated',
  },
]

const SEED_TRANSFERS = [
  {
    id: 'tr_1', date: daysAgo(1), fromOutletId: 'o0', toOutletId: 'o1',
    items: [{ productId: 'p1', lotId: 'lot6', qty: 80 }],
    transferredBy: 'Thabo Nkosi', notes: 'Morning delivery',
  },
  {
    id: 'tr_2', date: daysAgo(1), fromOutletId: 'o0', toOutletId: 'o2',
    items: [{ productId: 'p1', lotId: 'lot6', qty: 60 }, { productId: 'p3', lotId: 'lot7', qty: 40 }],
    transferredBy: 'Thabo Nkosi', notes: '',
  },
]

const SEED_SALES = [
  { id: 'sal1', date: daysAgo(1), outletId: 'o1', productId: 'p1', variant: '800g', qty: 24, unitPrice: 15.99, total: 383.76, cashier: 'Zanele Khumalo' },
  { id: 'sal2', date: daysAgo(1), outletId: 'o1', productId: 'p3', variant: '800g', qty: 18, unitPrice: 16.99, total: 305.82, cashier: 'Zanele Khumalo' },
  { id: 'sal3', date: daysAgo(1), outletId: 'o1', productId: 'p4', variant: '6-pack', qty: 32, unitPrice: 14.50, total: 464.00, cashier: 'Zanele Khumalo' },
  { id: 'sal4', date: today(),    outletId: 'o1', productId: 'p1', variant: '800g', qty: 15, unitPrice: 15.99, total: 239.85, cashier: 'Zanele Khumalo' },
  { id: 'sal5', date: today(),    outletId: 'o1', productId: 'p4', variant: '6-pack', qty: 10, unitPrice: 14.50, total: 145.00, cashier: 'Zanele Khumalo' },
]

const OUTLET_MOCK_STATS = [
  { outletId: 'o1',  salesToday: 4280.50,  salesMtd: 182400,  stockAlerts: 1, status: 'open'   },
  { outletId: 'o2',  salesToday: 6150.00,  salesMtd: 241000,  stockAlerts: 0, status: 'open'   },
  { outletId: 'o3',  salesToday: 3890.00,  salesMtd: 158200,  stockAlerts: 2, status: 'open'   },
  { outletId: 'o4',  salesToday: 5200.00,  salesMtd: 209800,  stockAlerts: 0, status: 'open'   },
  { outletId: 'o5',  salesToday: 4680.00,  salesMtd: 178300,  stockAlerts: 1, status: 'open'   },
  { outletId: 'o6',  salesToday: 7100.00,  salesMtd: 295000,  stockAlerts: 0, status: 'open'   },
  { outletId: 'o7',  salesToday: 3200.00,  salesMtd: 131000,  stockAlerts: 3, status: 'open'   },
  { outletId: 'o8',  salesToday: 4900.00,  salesMtd: 197500,  stockAlerts: 0, status: 'open'   },
  { outletId: 'o9',  salesToday: 3750.00,  salesMtd: 151200,  stockAlerts: 1, status: 'open'   },
  { outletId: 'o10', salesToday: 5600.00,  salesMtd: 226000,  stockAlerts: 0, status: 'open'   },
  { outletId: 'o11', salesToday: 2950.00,  salesMtd: 119200,  stockAlerts: 0, status: 'open'   },
]

export function initData() {
  const init = (key, data) => { if (!localStorage.getItem(key)) save(key, data) }
  init(KEYS.USERS,             SEED_USERS)
  init(KEYS.TILLS,             SEED_TILLS)
  init(KEYS.SHIFTS,            SEED_SHIFTS)
  init(KEYS.OUTLETS,           SEED_OUTLETS)
  init(KEYS.FLEET,             SEED_FLEET)
  init(KEYS.PRODUCTS,          SEED_PRODUCTS)
  init(KEYS.RAW_MATERIALS,     SEED_RAW_MATERIALS)
  init(KEYS.RECIPES,           SEED_RECIPES)
  init(KEYS.LOTS,              SEED_LOTS)
  init(KEYS.BATCHES,           SEED_BATCHES)
  init(KEYS.DRIVER_LOADOUTS,   SEED_DRIVER_LOADOUTS)
  init(KEYS.DRIVER_SALES,      SEED_DRIVER_SALES)
  init(KEYS.CASHUPS,           SEED_CASHUPS)
  init(KEYS.CUSTOMERS,         SEED_CUSTOMERS)
  init(KEYS.INVOICES,          SEED_INVOICES)
  init(KEYS.ORDERS,            SEED_ORDERS)
  init(KEYS.MAINTENANCE,       SEED_MAINTENANCE)
  init(KEYS.FUEL,              SEED_FUEL)
  init(KEYS.CHECKLISTS,        SEED_CHECKLISTS)
  init(KEYS.CHECKLIST_ENTRIES, SEED_CHECKLIST_ENTRIES)
  init(KEYS.GRV,               SEED_GRV)
  init(KEYS.TRANSFERS,         SEED_TRANSFERS)
  init(KEYS.SALES,             SEED_SALES)
}

export { OUTLET_MOCK_STATS }
