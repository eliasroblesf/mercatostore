import { CategoryItem, Product, StoreSettings } from '../types/store';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_curated_objects_1797628592249.jpg';
export const BRAND_LOGO_PATH = '/assets/aistudio/image_efd10921.png';

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'electronics', labelEn: 'Electronics', labelEs: 'Electrónica', fbCategory: 'Electronics' },
  { id: 'furniture', labelEn: 'Furniture', labelEs: 'Muebles', fbCategory: 'Furniture' },
  {
    id: 'audio',
    labelEn: 'Audio & Music',
    labelEs: 'Audio y Música',
    fbCategory: 'Electronics > Home Audio & Headphones',
  },
  {
    id: 'kitchen',
    labelEn: 'Home & Kitchen',
    labelEs: 'Hogar y Cocina',
    fbCategory: 'Home Goods > Kitchen & Dining',
  },
  { id: 'fashion', labelEn: 'Fashion', labelEs: 'Moda', fbCategory: 'Apparel & Accessories' },
  { id: 'art', labelEn: 'Art & Prints', labelEs: 'Arte y Láminas', fbCategory: 'Home Goods > Home Decor' },
  { id: 'sports', labelEn: 'Sports & Outdoors', labelEs: 'Deportes', fbCategory: 'Sporting Goods' },
  { id: 'other', labelEn: 'Other', labelEs: 'Otros', fbCategory: 'Miscellaneous' },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Mercato',
  sellerName: 'Elías & Mariana',
  taglineEn: 'Well-kept objects, ready for a second home.',
  taglineEs: 'Objetos bien cuidados, listos para un segundo hogar.',
  city: 'San José, Costa Rica',
  currency: 'CRC',
  whatsappPhone: '+50688814955',
  contactEmail: 'eliasymariana2023@gmail.com',
  autoOpenFbOnPublish: true,
  sellerPin: '021003',
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'item-camera-xpro3',
    titleEn: 'Fujifilm X-Pro3 Rangefinder Camera + XF 35mm f/2',
    titleEs: 'Cámara Fujifilm X-Pro3 + Lente XF 35mm f/2',
    descriptionEn:
      'Dura Silver titanium body with crisp optical/electronic hybrid viewfinder. Barely 2,400 shutter actuations. Includes original box, two batteries, leather wrist strap, and XF 35mm f/2 R WR lens with clean glass.',
    descriptionEs:
      'Cuerpo de titanio Dura Silver con visor híbrido óptico y electrónico impecable. Apenas 2,400 disparos. Incluye caja original, dos baterías, correa de cuero y lente XF 35mm f/2 R WR con cristales perfectos.',
    price: 725000,
    originalPrice: 950000,
    category: 'electronics',
    condition: 'like_new',
    status: 'available',
    images: ['/src/assets/images/item_camera_fujifilm_1797628594123.jpg'],
    location: 'San José, Costa Rica',
    createdAt: '2026-12-16T14:20:00.000Z',
    updatedAt: '2026-12-16T14:20:00.000Z',
    fbMarketplace: {
      posted: true,
      postedAt: '2026-12-16T14:35:00.000Z',
      fbCategory: 'Electronics > Cameras',
    },
  },
  {
    id: 'item-walnut-lounge-chair',
    titleEn: 'Mid-Century Walnut & Cognac Leather Lounge Chair',
    titleEs: 'Sillón Mid-Century de Nogal y Piel Coñac',
    descriptionEn:
      'Molded solid walnut veneer shell paired with supple full-grain cognac aniline leather cushions. Smooth 360-degree swivel base. Kept in a smoke-free studio—leather has developed a light, even patina.',
    descriptionEs:
      'Carcasa moldeada en chapa de nogal sólido con cojines en piel anilina color coñac de grano completo. Base giratoria de 360 grados. Cuidado en estudio libre de humo; la piel conserva una textura impecable.',
    price: 445000,
    originalPrice: 645000,
    category: 'furniture',
    condition: 'gently_used',
    status: 'available',
    images: ['/src/assets/images/item_chair_lounge_1797628594764.jpg'],
    location: 'San José, Costa Rica',
    createdAt: '2026-12-15T18:10:00.000Z',
    updatedAt: '2026-12-15T18:10:00.000Z',
    fbMarketplace: {
      posted: false,
      fbCategory: 'Home & Garden > Furniture',
    },
  },
  {
    id: 'item-studio-headphones',
    titleEn: 'Aether Series 7 Wireless Studio Headphones',
    titleEs: 'Audífonos Inalámbricos de Estudio Aether Series 7',
    descriptionEn:
      'Brushed aluminum earcups with perforated lambskin cushions, adaptive noise cancellation, and 45-hour battery life via USB-C. Comes with hardshell travel case and braided audio cable.',
    descriptionEs:
      'Copas de aluminio cepillado con almohadillas de piel perforada, cancelación adaptativa de ruido y hasta 45 horas de batería por USB-C. Incluye estuche rígido de viaje y cable trenzado.',
    price: 135000,
    originalPrice: 199000,
    category: 'audio',
    condition: 'like_new',
    status: 'available',
    images: ['/src/assets/images/item_headphones_studio_1797628595455.jpg'],
    location: 'San José, Costa Rica',
    createdAt: '2026-12-14T11:05:00.000Z',
    updatedAt: '2026-12-14T11:05:00.000Z',
    fbMarketplace: {
      posted: true,
      postedAt: '2026-12-14T11:15:00.000Z',
      fbCategory: 'Electronics > Headphones',
    },
  },
  {
    id: 'item-walnut-turntable',
    titleEn: 'Belt-Drive Walnut Vinyl Turntable',
    titleEs: 'Tocadiscos de Vinilo en Nogal con Tracción por Correa',
    descriptionEn:
      'Solid walnut plinth, precision machined aluminum platter, built-in switchable phono preamp, and carbon tonearm with Audio-Technica cartridge. Ready to plug into powered speakers.',
    descriptionEs:
      'Base de nogal macizo, plato de aluminio maquinado de precisión, preamplificador de phono integrado y brazo calibrado con cápsula Audio-Technica. Listo para conectar a bocinas activas.',
    price: 210000,
    originalPrice: 290000,
    category: 'audio',
    condition: 'like_new',
    status: 'available',
    images: ['/src/assets/images/item_turntable_vinyl_1797628596283.jpg'],
    location: 'San José, Costa Rica',
    createdAt: '2026-12-12T16:40:00.000Z',
    updatedAt: '2026-12-12T16:40:00.000Z',
    fbMarketplace: {
      posted: false,
      fbCategory: 'Electronics > Home Audio',
    },
  },
  {
    id: 'item-espresso-machine',
    titleEn: 'Compact Stainless Steel Home Espresso Machine',
    titleEs: 'Cafetera Espresso Doméstica de Acero Inoxidable',
    descriptionEn:
      'Single-boiler 9-bar espresso machine with pressure gauge, commercial 58mm walnut portafilter, and articulating steam wand. Descaled monthly and used exclusively with filtered water.',
    descriptionEs:
      'Máquina de espresso de 9 bares con manómetro de presión, portafiltro comercial de 58mm con mango de nogal y lanceta de vapor. Descalcificada mensualmente y usada solo con agua filtrada.',
    price: 270000,
    originalPrice: 375000,
    category: 'kitchen',
    condition: 'gently_used',
    status: 'available',
    images: ['/src/assets/images/item_espresso_machine_1797628596983.jpg'],
    location: 'San José, Costa Rica',
    createdAt: '2026-12-10T09:15:00.000Z',
    updatedAt: '2026-12-10T09:15:00.000Z',
    fbMarketplace: {
      posted: false,
      fbCategory: 'Home & Garden > Kitchen Appliances',
    },
  },
  {
    id: 'item-swiss-archival-print',
    titleEn: 'Framed Swiss Geometric Exhibition Print (50 × 70 cm)',
    titleEs: 'Lámina de Exposición Geométrica Suiza Enmarcada (50 × 70 cm)',
    descriptionEn:
      'Archival matte giclée print on 310gsm Hahnemühle cotton rag paper, mounted in a solid natural oak gallery frame with anti-reflective museum glass.',
    descriptionEs:
      'Impresión giclée de archivo sobre papel de algodón Hahnemühle de 310g, montada en marco de roble natural sólido con vidrio antirreflejante de galería.',
    price: 85000,
    originalPrice: 110000,
    category: 'art',
    condition: 'new',
    status: 'sold',
    images: ['builtin:swiss-print'],
    location: 'San José, Costa Rica',
    createdAt: '2026-12-04T15:00:00.000Z',
    updatedAt: '2026-12-09T19:30:00.000Z',
    soldAt: '2026-12-09T19:30:00.000Z',
    fbMarketplace: {
      posted: true,
      postedAt: '2026-12-04T15:10:00.000Z',
      fbCategory: 'Home & Garden > Home Decor',
    },
  },
];
