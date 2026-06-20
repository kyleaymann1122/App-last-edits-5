export const SERVICES = [
  { id: 'plumbing', name: 'سباكة', nameEn: 'Plumbing', icon: 'droplet', color: '#3B82F6' },
  { id: 'electrical', name: 'كهرباء', nameEn: 'Electrical', icon: 'zap', color: '#F59E0B' },
  { id: 'ac', name: 'تكييف', nameEn: 'AC & Cooling', icon: 'wind', color: '#06B6D4' },
  { id: 'carpentry', name: 'نجارة', nameEn: 'Carpentry', icon: 'tool', color: '#8B5E3C' },
  { id: 'appliance', name: 'صيانة أجهزة', nameEn: 'Appliance Repair', icon: 'settings', color: '#6366F1' },
  { id: 'painting', name: 'دهانات', nameEn: 'Painting', icon: 'edit-2', color: '#EC4899' },
  { id: 'cleaning', name: 'تنظيف', nameEn: 'Cleaning', icon: 'trash-2', color: '#10B981' },
  { id: 'other', name: 'خدمات أخرى', nameEn: 'Other Services', icon: 'more-horizontal', color: '#6B7280' },
];

export const AREAS = [
  'مدينة نصر', 'مصر الجديدة', 'الزمالك', 'المعادي', 'التجمع الخامس',
  'الشيخ زايد', '6 أكتوبر', 'المهندسين', 'الدقي', 'بولاق',
  'شبرا', 'عين شمس', 'مدينة بدر', 'الرحاب', 'الشروق',
  'مصر القديمة', 'حلوان', 'الهرم', 'الجيزة', 'فيصل',
];

export interface EgyptianLocation {
  id: string;
  nameAr: string;
  nameEn: string;
  governorateAr: string;
  governorateEn: string;
  lat: number;
  lng: number;
}

export const EGYPTIAN_LOCATIONS: EgyptianLocation[] = [
  // Cairo
  { id: 'nasr-city', nameAr: 'مدينة نصر', nameEn: 'Nasr City', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0626, lng: 31.3361 },
  { id: 'heliopolis', nameAr: 'مصر الجديدة', nameEn: 'Heliopolis', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0875, lng: 31.3217 },
  { id: 'zamalek', nameAr: 'الزمالك', nameEn: 'Zamalek', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0617, lng: 31.2218 },
  { id: 'maadi', nameAr: 'المعادي', nameEn: 'Maadi', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 29.9588, lng: 31.2566 },
  { id: 'new-cairo', nameAr: 'التجمع الخامس', nameEn: 'New Cairo', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0271, lng: 31.4729 },
  { id: 'mohandessin', nameAr: 'المهندسين', nameEn: 'Mohandessin', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 30.0601, lng: 31.2118 },
  { id: 'dokki', nameAr: 'الدقي', nameEn: 'Dokki', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 30.0391, lng: 31.2085 },
  { id: 'boulaq', nameAr: 'بولاق', nameEn: 'Boulaq', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0645, lng: 31.2345 },
  { id: 'shubra', nameAr: 'شبرا', nameEn: 'Shubra', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.1027, lng: 31.2497 },
  { id: 'ain-shams', nameAr: 'عين شمس', nameEn: 'Ain Shams', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.1258, lng: 31.3325 },
  { id: 'badr', nameAr: 'مدينة بدر', nameEn: 'Badr City', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.1116, lng: 31.7414 },
  { id: 'rehab', nameAr: 'الرحاب', nameEn: 'El Rehab', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0636, lng: 31.5060 },
  { id: 'shorouk', nameAr: 'الشروق', nameEn: 'El Shorouk', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.1442, lng: 31.6206 },
  { id: 'old-cairo', nameAr: 'مصر القديمة', nameEn: 'Old Cairo', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 29.9898, lng: 31.2442 },
  { id: 'helwan', nameAr: 'حلوان', nameEn: 'Helwan', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 29.8452, lng: 31.3344 },
  { id: 'haram', nameAr: 'الهرم', nameEn: 'Haram', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 30.0029, lng: 31.1993 },
  { id: 'giza', nameAr: 'الجيزة', nameEn: 'Giza', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 30.0121, lng: 31.2135 },
  { id: 'faisal', nameAr: 'فيصل', nameEn: 'Faisal', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 29.9956, lng: 31.1573 },
  { id: 'sheikh-zayed', nameAr: 'الشيخ زايد', nameEn: 'Sheikh Zayed', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 30.0252, lng: 30.9706 },
  { id: '6th-october', nameAr: '6 أكتوبر', nameEn: '6th of October', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 29.9386, lng: 30.9260 },
  // Alexandria
  { id: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria', governorateAr: 'الإسكندرية', governorateEn: 'Alexandria', lat: 31.2001, lng: 29.9187 },
  { id: 'smouha', nameAr: 'سموحة', nameEn: 'Smouha', governorateAr: 'الإسكندرية', governorateEn: 'Alexandria', lat: 31.2089, lng: 29.9453 },
  { id: 'mahtat-masr', nameAr: 'محطة مصر', nameEn: 'Mahtat Masr', governorateAr: 'الإسكندرية', governorateEn: 'Alexandria', lat: 31.1970, lng: 29.9003 },
  { id: 'mandara', nameAr: 'المندرة', nameEn: 'El Mandara', governorateAr: 'الإسكندرية', governorateEn: 'Alexandria', lat: 31.2830, lng: 30.0232 },
  { id: 'miami', nameAr: 'ميامي', nameEn: 'Miami', governorateAr: 'الإسكندرية', governorateEn: 'Alexandria', lat: 31.2610, lng: 30.0071 },
  // Giza extra
  { id: 'agouza', nameAr: 'العجوزة', nameEn: 'Agouza', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 30.0555, lng: 31.2105 },
  { id: 'imbaba', nameAr: 'إمبابة', nameEn: 'Imbaba', governorateAr: 'الجيزة', governorateEn: 'Giza', lat: 30.0834, lng: 31.2166 },
  // Qalyubia
  { id: 'shubra-el-khema', nameAr: 'شبرا الخيمة', nameEn: 'Shubra El Kheima', governorateAr: 'القليوبية', governorateEn: 'Qalyubia', lat: 30.1283, lng: 31.2419 },
  { id: 'qalyub', nameAr: 'قليوب', nameEn: 'Qalyub', governorateAr: 'القليوبية', governorateEn: 'Qalyubia', lat: 30.1878, lng: 31.2044 },
  // Cairo extra districts
  { id: 'abbassia', nameAr: 'العباسية', nameEn: 'Abbassia', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0790, lng: 31.2792 },
  { id: 'sayeda-zeinab', nameAr: 'السيدة زينب', nameEn: 'Sayeda Zeinab', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0299, lng: 31.2399 },
  { id: 'hadayek-helwan', nameAr: 'حدائق حلوان', nameEn: 'Hadayek Helwan', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 29.8892, lng: 31.3154 },
  { id: 'masr-el-qadima', nameAr: 'مصر القديمة', nameEn: 'Old Cairo', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 29.9898, lng: 31.2442 },
  { id: 'zahraa-maadi', nameAr: 'زهراء المعادي', nameEn: 'Zahraa El Maadi', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 29.9423, lng: 31.2676 },
  { id: 'katameya', nameAr: 'القطامية', nameEn: 'Katameya', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.0048, lng: 31.4659 },
  { id: 'el-marg', nameAr: 'المرج', nameEn: 'El Marg', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.1461, lng: 31.3477 },
  { id: 'matariya', nameAr: 'المطرية', nameEn: 'El Matariya', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.1225, lng: 31.3094 },
  { id: 'zawyet-el-hamra', nameAr: 'زاوية الحمراء', nameEn: 'Zawyet El Hamra', governorateAr: 'القاهرة', governorateEn: 'Cairo', lat: 30.1046, lng: 31.2740 },
];

export function searchEgyptianLocations(query: string): EgyptianLocation[] {
  if (!query || query.trim().length < 2) return [];
  const q = query.trim().toLowerCase();
  return EGYPTIAN_LOCATIONS.filter(loc =>
    loc.nameAr.includes(query.trim()) ||
    loc.nameEn.toLowerCase().includes(q) ||
    loc.governorateAr.includes(query.trim()) ||
    loc.governorateEn.toLowerCase().includes(q)
  ).slice(0, 8);
}

export const AREA_COORDS: Record<string, { lat: number; lng: number }> = {
  'مدينة نصر':    { lat: 30.0626, lng: 31.3361 },
  'مصر الجديدة':  { lat: 30.0875, lng: 31.3217 },
  'الزمالك':      { lat: 30.0617, lng: 31.2218 },
  'المعادي':      { lat: 29.9588, lng: 31.2566 },
  'التجمع الخامس':{ lat: 30.0271, lng: 31.4729 },
  'الشيخ زايد':   { lat: 30.0252, lng: 30.9706 },
  '6 أكتوبر':     { lat: 29.9386, lng: 30.9260 },
  'المهندسين':    { lat: 30.0601, lng: 31.2118 },
  'الدقي':        { lat: 30.0391, lng: 31.2085 },
  'بولاق':        { lat: 30.0645, lng: 31.2345 },
  'شبرا':         { lat: 30.1027, lng: 31.2497 },
  'عين شمس':      { lat: 30.1258, lng: 31.3325 },
  'مدينة بدر':    { lat: 30.1116, lng: 31.7414 },
  'الرحاب':       { lat: 30.0636, lng: 31.5060 },
  'الشروق':       { lat: 30.1442, lng: 31.6206 },
  'مصر القديمة':  { lat: 29.9898, lng: 31.2442 },
  'حلوان':        { lat: 29.8452, lng: 31.3344 },
  'الهرم':        { lat: 30.0029, lng: 31.1993 },
  'الجيزة':       { lat: 30.0121, lng: 31.2135 },
  'فيصل':         { lat: 29.9956, lng: 31.1573 },
};

export const URGENCY_OPTIONS = [
  { id: 'urgent', name: 'عاجل – خلال ساعات', nameEn: 'Urgent – within hours', color: '#E53935' },
  { id: 'today', name: 'اليوم', nameEn: 'Today', color: '#F59E0B' },
  { id: 'flexible', name: 'وقت مناسب', nameEn: 'Flexible', color: '#27AE60' },
];

export const PAYMENT_METHODS = [
  { id: 'vodafone', name: 'فودافون كاش', color: '#E60026', number: '010XXXXXXXX' },
  { id: 'instapay', name: 'إنستا باي', color: '#1A6B3C', number: 'wedodo@instapay' },
  { id: 'fawry', name: 'فوري', color: '#F4900A', number: '12345678' },
  { id: 'card', name: 'بطاقة بنكية', color: '#3B82F6', number: '' },
  { id: 'link', name: 'لينك دفع', color: '#6366F1', number: 'pay.wedodo.eg/worker' },
];

export const HELP_ISSUE_TYPES = [
  { id: 'payment', name: 'مشكلة في الدفع' },
  { id: 'worker', name: 'مشكلة مع حرفي' },
  { id: 'account', name: 'مشكلة في الحساب' },
  { id: 'request', name: 'مشكلة في الطلب' },
  { id: 'other', name: 'أخرى' },
];

export const SEED_WORKERS = [
  {
    id: 'w1', userId: 'u_worker1', name: 'محمد الأسطى', phone: '01012345678',
    whatsapp: '01012345678', service: 'plumbing', serviceName: 'سباكة',
    areas: ['مدينة نصر', 'عين شمس', 'المطرية'],
    experience: 8, priceMin: 100, priceMax: 300,
    bio: 'سباك محترف بخبرة 8 سنين في كل أنواع أعمال السباكة والصرف الصحي',
    rating: 4.8, reviewCount: 42, verified: true, isSubscribed: true,
    approved: true, blocked: false, joinedAt: '2023-01-15T00:00:00Z',
    unlockedLeads: [], plan: 'paid' as const, idVerified: true,
    lat: 30.0626, lng: 31.3361,
  },
  {
    id: 'w2', userId: 'u_worker2', name: 'أحمد الكهربائي', phone: '01098765432',
    whatsapp: '01098765432', service: 'electrical', serviceName: 'كهرباء',
    areas: ['المهندسين', 'الدقي', 'الزمالك', 'العجوزة'],
    experience: 12, priceMin: 150, priceMax: 500,
    bio: 'كهربائي معتمد ومتخصص في التمديدات المنزلية والتجارية وتوفير الطاقة',
    rating: 4.9, reviewCount: 87, verified: true, isSubscribed: true,
    approved: true, blocked: false, joinedAt: '2022-06-10T00:00:00Z',
    unlockedLeads: [], plan: 'paid' as const, idVerified: true,
    lat: 30.0601, lng: 31.2118,
  },
  {
    id: 'w3', userId: 'u_worker3', name: 'خالد صيانة التكييف', phone: '01155544433',
    whatsapp: '01155544433', service: 'ac', serviceName: 'تكييف',
    areas: ['المعادي', 'التجمع الخامس', 'الرحاب', 'مدينة نصر'],
    experience: 6, priceMin: 200, priceMax: 800,
    bio: 'متخصص في صيانة وتركيب التكييفات لجميع الماركات، خدمة سريعة وضمان على الأعمال',
    rating: 4.7, reviewCount: 31, verified: true, isSubscribed: true,
    approved: true, blocked: false, joinedAt: '2023-03-20T00:00:00Z',
    unlockedLeads: [], plan: 'paid' as const, idVerified: false,
    lat: 29.9588, lng: 31.2566,
  },
  {
    id: 'w4', userId: 'u_worker4', name: 'علي النجار', phone: '01234567890',
    whatsapp: '01234567890', service: 'carpentry', serviceName: 'نجارة',
    areas: ['الهرم', 'الجيزة', 'فيصل', '6 أكتوبر'],
    experience: 15, priceMin: 200, priceMax: 1000,
    bio: 'نجار محترف متخصص في الأثاث والديكور الخشبي وأعمال التشطيبات',
    rating: 4.6, reviewCount: 55, verified: true, isSubscribed: true,
    approved: true, blocked: false, joinedAt: '2022-01-01T00:00:00Z',
    unlockedLeads: [], plan: 'paid' as const, idVerified: true,
    lat: 30.0029, lng: 31.1993,
  },
  {
    id: 'w5', userId: 'u_worker5', name: 'إبراهيم دهانات', phone: '01567891234',
    whatsapp: '01567891234', service: 'painting', serviceName: 'دهانات',
    areas: ['شبرا', 'عين شمس', 'مدينة نصر'],
    experience: 10, priceMin: 100, priceMax: 600,
    bio: 'دهان محترف ومتقن في جميع أنواع الدهانات الداخلية والخارجية',
    rating: 4.5, reviewCount: 28, verified: false, isSubscribed: true,
    approved: true, blocked: false, joinedAt: '2023-05-12T00:00:00Z',
    unlockedLeads: [], plan: 'paid' as const, idVerified: false,
    lat: 30.1027, lng: 31.2497,
  },
];

export const SEED_REQUESTS = [
  {
    id: 'req1', service: 'plumbing', serviceName: 'سباكة',
    area: 'مدينة نصر', urgency: 'urgent', urgencyName: 'عاجل – خلال ساعات',
    description: 'عندي تسريب مياه في الحمام من تحت الأرضية وبيأثر على الجيران',
    phone: '01000000001', status: 'pending' as const,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    customerId: 'u_cust1', customerName: 'أحمد محمد',
    lat: 30.0650, lng: 31.3380,
  },
  {
    id: 'req2', service: 'electrical', serviceName: 'كهرباء',
    area: 'المهندسين', urgency: 'today', urgencyName: 'اليوم',
    description: 'اللمبات بتوع الصالة مش شغالة ومحتاج أعرف السبب ويتصلح',
    phone: '01000000002', status: 'pending' as const,
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    customerId: 'u_cust2', customerName: 'سارة علي',
    lat: 30.0610, lng: 31.2140,
  },
  {
    id: 'req3', service: 'ac', serviceName: 'تكييف',
    area: 'المعادي', urgency: 'flexible', urgencyName: 'وقت مناسب',
    description: 'التكييف مش بيبرد كويس وبيعمل صوت',
    phone: '01000000003', status: 'pending' as const,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    customerId: 'u_cust3', customerName: 'محمود حسن',
    lat: 29.9600, lng: 31.2580,
  },
];

export const SEED_REVIEWS = [
  {
    id: 'rv1', workerId: 'w1', customerId: 'u_cust1',
    customerName: 'أحمد محمد', rating: 5,
    comment: 'شغل ممتاز ونظيف، وصل في الوقت المحدد وحل المشكلة بسرعة',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'rv2', workerId: 'w2', customerId: 'u_cust2',
    customerName: 'سارة علي', rating: 5,
    comment: 'كهربائي محترف جداً، عارف شغله وأسعاره معقولة',
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
  },
];
