import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { auth } from '../lib/auth.js';
import { User, type UserRole } from '../models/User.js';
import { WasteCategory } from '../models/WasteCategory.js';
import { ServiceArea } from '../models/ServiceArea.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';

async function ensureUser(params: {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
}) {
  const existing = await User.findOne({ email: params.email.toLowerCase() });
  if (existing) {
    if (existing.role !== params.role || existing.isActive !== true) {
      existing.role = params.role;
      existing.isActive = true;
      existing.emailVerified = true;
      await existing.save();
    }
    console.log(`User already exists: ${params.email} (${params.role})`);
    return existing;
  }

  const created = await auth.api.signUpEmail({
    body: {
      name: params.name,
      email: params.email.toLowerCase(),
      password: params.password,
      phone: params.phone,
    },
  });

  if (!created?.user?.id) {
    throw new Error(`Failed to create seeded user: ${params.email}`);
  }

  const updated = await User.findByIdAndUpdate(
    created.user.id,
    {
      $set: {
        role: params.role,
        phone: params.phone,
        isActive: true,
        emailVerified: true,
      },
    },
    { new: true }
  );

  console.log(`Seeded ${params.role}: ${params.email}`);
  return updated;
}

async function seed() {
  await connectDB();

  // 1. Seed initial Admin, demo Operator, and demo Customer
  await ensureUser({
    name: env.adminName,
    email: env.adminEmail,
    password: env.adminPassword,
    phone: env.adminPhone,
    role: 'admin',
  });

  await ensureUser({
    name: 'Tariq Mahmud (Operator)',
    email: 'operator@ecocycle.com',
    password: 'Operator@123456',
    phone: '+8801711111111',
    role: 'operator',
  });

  await ensureUser({
    name: 'Rafiqul Islam (Operator)',
    email: 'rafiq.operator@ecocycle.com',
    password: 'Operator@123456',
    phone: '+8801711111112',
    role: 'operator',
  });

  await ensureUser({
    name: 'Mehedi Hasan (Operator)',
    email: 'mehedi.operator@ecocycle.com',
    password: 'Operator@123456',
    phone: '+8801711111113',
    role: 'operator',
  });

  await ensureUser({
    name: 'Kamrul Hasan (Operator)',
    email: 'kamrul.operator@ecocycle.com',
    password: 'Operator@123456',
    phone: '+8801711111114',
    role: 'operator',
  });

  await ensureUser({
    name: 'Sadia Afrin (Operator)',
    email: 'sadia.operator@ecocycle.com',
    password: 'Operator@123456',
    phone: '+8801711111115',
    role: 'operator',
  });

  await ensureUser({
    name: 'Nadia Rahman (Customer)',
    email: 'customer@ecocycle.com',
    password: 'Customer@123456',
    phone: '+8801722222222',
    role: 'customer',
  });

  // 2. Seed Waste Categories
  const categories = [
    {
      name: 'Plastic & Polymers',
      description:
        'Clean household and commercial plastics sorted for pelletizing and manufacturing.',
      image:
        'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'PET water & soda bottles',
        'HDPE detergent jugs',
        'Clean food containers',
        'Packaging films & wrap',
      ],
      pricePerKg: 25,
      isActive: true,
    },
    {
      name: 'Paper & Cardboard',
      description:
        'Dry paper, office documents, newspapers, and corrugated cardboard boxes.',
      image:
        'https://images.unsplash.com/photo-1589634749000-1e72ec00a13f?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Corrugated shipping boxes',
        'Newspapers & magazines',
        'Office printer paper',
        'Paperboard packaging',
      ],
      pricePerKg: 15,
      isActive: true,
    },
    {
      name: 'Glass Containers',
      description:
        'Clear, green, and amber glass bottles and jars ready for crushing and remelting.',
      image:
        'https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Beverage glass bottles',
        'Food & jam jars',
        'Cosmetic glass containers',
      ],
      pricePerKg: 20,
      isActive: true,
    },
    {
      name: 'Metal & Aluminum',
      description:
        'Ferrous and non-ferrous scrap metals including cans, tins, and household fixtures.',
      image:
        'https://images.unsplash.com/photo-1567393528677-d6adae7d4a0a?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Aluminum beverage cans',
        'Tin food cans',
        'Copper & brass scrap',
        'Small steel fixtures',
      ],
      pricePerKg: 45,
      isActive: true,
    },
    {
      name: 'Electronic Waste (E-Waste)',
      description:
        'Safe recovery of circuit boards, cables, and obsolete electronics to prevent toxic landfilling.',
      image:
        'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Old laptops & smartphones',
        'Chargers & copper cables',
        'Keyboards & monitors',
        'Small home appliances',
      ],
      pricePerKg: 80,
      isActive: true,
    },
    {
      name: 'Organic & Green Waste',
      description:
        'Biodegradable kitchen scraps and yard trimmings converted into nutrient-rich compost.',
      image:
        'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Fruit & vegetable peels',
        'Coffee grounds & tea leaves',
        'Garden leaves & grass clippings',
      ],
      pricePerKg: 12,
      isActive: true,
    },
    {
      name: 'Textile & Garment Scrap',
      description:
        'Clean used clothing, denim, and garment factory fabric offcuts recycled into fiber and rags.',
      image:
        'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Old clothes & denim jeans',
        'Garment cutting jhut & fabric rolls',
        'Cotton bedsheets & curtains',
        'Tailoring cotton offcuts',
      ],
      pricePerKg: 30,
      isActive: true,
    },
    {
      name: 'Batteries & Power Cells',
      description:
        'Safe collection and neutralization of spent lead-acid, lithium-ion, and household batteries.',
      image:
        'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'IPS & automotive lead-acid batteries',
        'Laptop & smartphone battery packs',
        'Old power banks & UPS cells',
        'Rechargeable AA/AAA cells',
      ],
      pricePerKg: 95,
      isActive: true,
    },
    {
      name: 'Rubber & Tires',
      description:
        'Worn vehicle tires, tubes, and industrial rubber scrap processed into crumb rubber.',
      image:
        'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Used car & motorcycle tires',
        'Bicycle inner tubes',
        'Rubber mats & conveyor strips',
        'Factory rubber gaskets',
      ],
      pricePerKg: 35,
      isActive: true,
    },
    {
      name: 'Wood & Furniture Waste',
      description:
        'Untreated timber, broken wooden furniture, and shipping pallets repurposed into particleboard.',
      image:
        'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Broken wooden chairs & tables',
        'Shipping pallets & crates',
        'Plywood & carpentry offcuts',
        'Clean construction timber',
      ],
      pricePerKg: 22,
      isActive: true,
    },
    {
      name: 'Used Cooking Oil & Fats',
      description:
        'Filtered restaurant and household waste cooking oil refined into clean biodiesel.',
      image:
        'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Used restaurant fryer oil (sealed)',
        'Household cooking oil leftovers',
        'Expired vegetable & palm oil',
      ],
      pricePerKg: 40,
      isActive: true,
    },
    {
      name: 'Medical Packaging (Non-Infectious)',
      description:
        'Clean, non-hazardous pharmaceutical blister packs, empty bottles, and clinic cardboard.',
      image:
        'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=900&q=80',
      acceptedItems: [
        'Empty medicine blister strips',
        'Clean syrup glass & plastic bottles',
        'Pharmacy outer paper cartons',
      ],
      pricePerKg: 50,
      isActive: true,
    },
  ];

  for (const cat of categories) {
    await WasteCategory.updateOne(
      { name: cat.name },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }
  console.log('Seeded waste categories.');

  // 3. Seed Service Areas
  const areas = [
    {
      name: 'Dhanmondi',
      city: 'Dhaka',
      description: 'Residential & commercial pickup coverage across Dhanmondi.',
      isActive: true,
    },
    {
      name: 'Gulshan',
      city: 'Dhaka',
      description: 'Daily scheduled waste sorting & pickup for Gulshan 1 & 2.',
      isActive: true,
    },
    {
      name: 'Banani',
      city: 'Dhaka',
      description: 'Office & household recyclable collection in Banani.',
      isActive: true,
    },
    {
      name: 'Uttara',
      city: 'Dhaka',
      description: 'All sectors of Uttara covered with morning & afternoon slots.',
      isActive: true,
    },
    {
      name: 'Mirpur',
      city: 'Dhaka',
      description: 'Community recycling & household waste pickup in Mirpur.',
      isActive: true,
    },
    {
      name: 'Luxmibazar',
      city: 'Old Dhaka',
      description: 'Household, campus & market recyclable collection in Luxmibazar.',
      isActive: true,
    },
    {
      name: 'Wari',
      city: 'Old Dhaka',
      description: 'Residential & commercial waste pickup coverage across Wari.',
      isActive: true,
    },
    {
      name: 'Sadarghat',
      city: 'Old Dhaka',
      description: 'Commercial packaging, plastic & riverfront area waste collection.',
      isActive: true,
    },
    {
      name: 'Lalbagh',
      city: 'Old Dhaka',
      description: 'Daily doorstep waste sorting & scheduled pickup in Lalbagh.',
      isActive: true,
    },
    {
      name: 'Chawkbazar',
      city: 'Old Dhaka',
      description: 'Wholesale market cardboard, plastic & recyclable pickup service.',
      isActive: true,
    },
    {
      name: 'Sutrapur',
      city: 'Old Dhaka',
      description: 'Neighborhood waste collection & recycling hub coverage in Sutrapur.',
      isActive: true,
    },
    {
      name: 'Shantinagar',
      city: 'Dhaka',
      description: 'Residential & apartment recyclable waste pickup across Shantinagar.',
      isActive: true,
    },
    {
      name: 'Moghbazar',
      city: 'Dhaka',
      description: 'Household & commercial waste sorting and pickup in Moghbazar.',
      isActive: true,
    },
    {
      name: 'Khilgaon',
      city: 'Dhaka',
      description: 'Daily doorstep waste pickup across Khilgaon & Taltola.',
      isActive: true,
    },
    {
      name: 'Tikatuli',
      city: 'Dhaka',
      description: 'Neighborhood & market recyclable waste collection in Tikatuli.',
      isActive: true,
    },
    {
      name: 'Bashundhara R/A',
      city: 'Dhaka',
      description: 'Scheduled residential & block-wise waste collection in Bashundhara.',
      isActive: true,
    },
    {
      name: 'Farmgate',
      city: 'Dhaka',
      description: 'Commercial office, campus & residential pickup around Farmgate.',
      isActive: true,
    },
    {
      name: 'Mohammadpur',
      city: 'Dhaka',
      description: 'Full residential & housing society waste pickup in Mohammadpur.',
      isActive: true,
    },
    {
      name: 'Motijheel',
      city: 'Dhaka',
      description: 'Corporate office paper, e-waste & packaging collection in Motijheel.',
      isActive: true,
    },
    {
      name: 'Paltan',
      city: 'Dhaka',
      description: 'Press, office & commercial recyclable pickup in Purana & Naya Paltan.',
      isActive: true,
    },
    {
      name: 'Kakrail',
      city: 'Dhaka',
      description: 'Household & institutional waste pickup coverage in Kakrail.',
      isActive: true,
    },
    {
      name: 'Malibagh',
      city: 'Dhaka',
      description: 'Scheduled residential & retail recyclable pickup in Malibagh.',
      isActive: true,
    },
    {
      name: 'Rampura',
      city: 'Dhaka',
      description: 'Doorstep household waste sorting and pickup across Rampura.',
      isActive: true,
    },
    {
      name: 'Badda',
      city: 'Dhaka',
      description: 'North, Middle & South Badda residential & commercial waste pickup.',
      isActive: true,
    },
    {
      name: 'Baridhara',
      city: 'Dhaka',
      description: 'Diplomatic & residential zone eco-friendly waste collection in Baridhara.',
      isActive: true,
    },
    {
      name: 'Mohakhali',
      city: 'Dhaka',
      description: 'Commercial tower, DOHS & residential pickup coverage in Mohakhali.',
      isActive: true,
    },
    {
      name: 'Tejgaon',
      city: 'Dhaka',
      description: 'Industrial packaging, e-waste & office recycling in Tejgaon.',
      isActive: true,
    },
    {
      name: 'Shahbagh',
      city: 'Dhaka',
      description: 'Institutional, campus & neighborhood pickup service in Shahbagh.',
      isActive: true,
    },
    {
      name: 'Kalabagan',
      city: 'Dhaka',
      description: 'Apartment & household recyclable waste collection in Kalabagan.',
      isActive: true,
    },
    {
      name: 'Shyamoli',
      city: 'Dhaka',
      description: 'Residential & healthcare-safe non-hazardous recyclable pickup in Shyamoli.',
      isActive: true,
    },
    {
      name: 'Jatrabari',
      city: 'Dhaka',
      description: 'Commercial & residential waste collection coverage in Jatrabari.',
      isActive: true,
    },
    {
      name: 'Azimpur',
      city: 'Dhaka',
      description: 'Residential colony & neighborhood waste sorting pickup in Azimpur.',
      isActive: true,
    },
    {
      name: 'Niketan',
      city: 'Dhaka',
      description: 'Planned residential society doorstep recycling pickup in Niketan.',
      isActive: true,
    },
  ];

  for (const area of areas) {
    await ServiceArea.updateOne(
      { name: area.name, city: area.city },
      { $setOnInsert: area },
      { upsert: true }
    );
  }
  console.log('Seeded service areas.');

  // 4. Seed Recycling Centers
  const centers = [
    {
      name: 'EcoCycle North Sorting Hub',
      address: 'Plot 14, Industrial Eco Zone, Uttara',
      city: 'Dhaka',
      phone: '+8801733000001',
      supportedCategories: ['Plastic & Polymers', 'Paper & Cardboard', 'Metal & Aluminum'],
      isActive: true,
    },
    {
      name: 'GreenLoop Central MRF',
      address: '28 Tejgaon Industrial Area',
      city: 'Dhaka',
      phone: '+8801733000002',
      supportedCategories: ['Glass Containers', 'Electronic Waste (E-Waste)', 'Plastic & Polymers'],
      isActive: true,
    },
    {
      name: 'BioEarth Composting Facility',
      address: 'Road 9, Savar Eco Park',
      city: 'Dhaka',
      phone: '+8801733000003',
      supportedCategories: ['Organic & Green Waste', 'Paper & Cardboard'],
      isActive: true,
    },
    {
      name: 'Buriganga South Recovery Hub',
      address: 'Plot 22, Postogola Eco Zone, Shyampur',
      city: 'Old Dhaka',
      phone: '+8801733000004',
      supportedCategories: ['Plastic & Polymers', 'Metal & Aluminum', 'Glass Containers'],
      isActive: true,
    },
    {
      name: 'Dhaka E-Waste & Battery Lab',
      address: '105 Hazaribagh Tech Park',
      city: 'Dhaka',
      phone: '+8801733000005',
      supportedCategories: ['Electronic Waste (E-Waste)', 'Batteries & Power Cells', 'Metal & Aluminum'],
      isActive: true,
    },
    {
      name: 'ReThread Textile & Wood Plant',
      address: 'Sector 4, Konabari Industrial Belt',
      city: 'Dhaka',
      phone: '+8801733000006',
      supportedCategories: ['Textile & Garment Scrap', 'Wood & Furniture Waste', 'Paper & Cardboard'],
      isActive: true,
    },
    {
      name: 'Metro Rubber & Tyre Reclaim',
      address: 'Plot 7, Demra-Matuail Green Zone',
      city: 'Dhaka',
      phone: '+8801733000007',
      supportedCategories: ['Rubber & Tires', 'Plastic & Polymers'],
      isActive: true,
    },
    {
      name: 'PureDrop BioDiesel & Pharma Hub',
      address: '44 Keraniganj Eco Industrial Block',
      city: 'Old Dhaka',
      phone: '+8801733000008',
      supportedCategories: ['Used Cooking Oil & Fats', 'Medical Packaging (Non-Infectious)'],
      isActive: true,
    },
  ];

  for (const center of centers) {
    await RecyclingCenter.updateOne(
      { name: center.name },
      { $setOnInsert: center },
      { upsert: true }
    );
  }
  console.log('Seeded recycling centers.');

  console.log('Database seeding completed!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
