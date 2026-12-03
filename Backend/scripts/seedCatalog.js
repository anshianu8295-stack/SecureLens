import 'dotenv/config';
import connectDB from '../config/db.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import adjustInventory from '../utils/adjustInventory.js';
import withTransaction from '../utils/withTransaction.js';

const catalog = [
  {
    category: {
      name: 'Dome Cameras',
      description: 'Discreet dome cameras for indoor and covered spaces.',
    },
    product: {
      name: 'SecureLens Apex Dome 4K',
      sku: 'SL-APEX-DOME-4K',
      description:
        'Indoor and covered-entry dome camera with detailed 8MP imaging, color night vision up to 30 m, and an IK10 vandal-resistant enclosure.',
      price: 289,
      stock: 20,
      image: '/assets/images/apex-dome.jpg',
      highlights: [
        '4K UHD (8MP)',
        'Color night vision up to 30 m',
        'IK10 vandal-resistant housing',
      ],
    },
  },
  {
    category: {
      name: 'Bullet Cameras',
      description: 'Long-range cameras for perimeter and outdoor monitoring.',
    },
    product: {
      name: 'SecureLens Sentry Bullet Pro',
      sku: 'SL-SENTRY-BULLET-PRO',
      description:
        'Outdoor bullet camera designed for long perimeter views, 4K recording, 60 m smart infrared night vision, and AI motion analytics.',
      price: 319,
      stock: 18,
      image: '/assets/images/sentry-bullet.jpg',
      highlights: ['4K Ultra HD', '60 m Smart IR', 'AI motion analytics'],
    },
  },
  {
    category: {
      name: 'PTZ Cameras',
      description: 'Pan-tilt-zoom cameras for wide areas and active monitoring.',
    },
    product: {
      name: 'SecureLens Horizon PTZ 360',
      sku: 'SL-HORIZON-PTZ-360',
      description:
        'High-coverage pan-tilt-zoom camera with 5MP imaging, 25× optical zoom, and auto-tracking for large indoor or outdoor spaces.',
      price: 449,
      stock: 8,
      image: '/assets/images/horizon-ptz.jpg',
      highlights: ['5MP Super HD', '25× optical zoom', 'Auto-tracking'],
    },
  },
  {
    category: {
      name: 'Wi-Fi Cameras',
      description: 'Wireless cameras for homes and small business spaces.',
    },
    product: {
      name: 'SecureLens AirGuard WiFi Mini',
      sku: 'SL-AIRGUARD-WIFI-MINI',
      description:
        'Compact wireless indoor camera with 2K QHD video, dual-band Wi-Fi 6 connectivity, and two-way audio for homes and small offices.',
      price: 179,
      stock: 24,
      image: '/assets/images/airguard-wifi.jpg',
      highlights: ['2K QHD', 'Wi-Fi 6 dual-band', 'Two-way audio'],
    },
  },
  {
    category: {
      name: 'Turret Cameras',
      description: 'Weather-resistant turret cameras for clear indoor and outdoor coverage.',
    },
    product: {
      name: 'SecureLens Guardian Turret 5MP',
      sku: 'SL-GUARDIAN-TURRET-5MP',
      description:
        'A 5MP PoE turret camera for entrances and outdoor walls, with color night vision, person detection, and an IP67 weather-resistant body.',
      price: 2799,
      compareAtPrice: 3299,
      stock: 14,
      image: '/assets/images/apex-dome.jpg',
      highlights: ['5MP high-detail video', 'Color night vision', 'IP67 weather resistant'],
    },
  },
  {
    category: {
      name: 'Bullet Cameras',
      description: 'Long-range cameras for perimeter and outdoor monitoring.',
    },
    product: {
      name: 'SecureLens NightWatch PoE Bullet 4K',
      sku: 'SL-NIGHTWATCH-BULLET-4K',
      description:
        'A 4K wired PoE bullet camera for driveways and perimeter monitoring, with smart infrared night vision and motion alerts.',
      price: 3499,
      compareAtPrice: 3999,
      stock: 16,
      image: '/assets/images/sentry-bullet.jpg',
      highlights: ['4K Ultra HD', 'Smart infrared night vision', 'PoE wired connection'],
    },
  },
  {
    category: {
      name: 'PTZ Cameras',
      description: 'Pan-tilt-zoom cameras for wide areas and active monitoring.',
    },
    product: {
      name: 'SecureLens Orbit PTZ 20×',
      sku: 'SL-ORBIT-PTZ-20X',
      description:
        'A 5MP pan-tilt-zoom camera for large compounds, with 20× optical zoom, preset patrol points, and automatic motion tracking.',
      price: 8999,
      compareAtPrice: 9999,
      stock: 6,
      image: '/assets/images/horizon-ptz.jpg',
      highlights: ['5MP video', '20× optical zoom', 'Pan, tilt, and auto-tracking'],
    },
  },
  {
    category: {
      name: 'Wi-Fi Cameras',
      description: 'Wireless cameras for homes and small business spaces.',
    },
    product: {
      name: 'SecureLens AirGuard Pan-Tilt 4MP',
      sku: 'SL-AIRGUARD-PT-4MP',
      description:
        'A 4MP indoor Wi-Fi camera with pan-and-tilt room coverage, two-way audio, motion alerts, and a privacy mode for home use.',
      price: 2199,
      compareAtPrice: 2699,
      stock: 20,
      image: '/assets/images/airguard-wifi.jpg',
      highlights: ['4MP video', 'Remote pan and tilt', 'Two-way audio and privacy mode'],
    },
  },
  {
    category: {
      name: 'Bullet Cameras',
      description: 'Long-range cameras for perimeter and outdoor monitoring.',
    },
    product: {
      name: 'SecureLens SolarGuard 4G Outdoor',
      sku: 'SL-SOLARGUARD-4G',
      description:
        'A wire-free outdoor camera for locations without Wi-Fi, using a solar charging panel and 4G connectivity for remote monitoring.',
      price: 5499,
      compareAtPrice: 6499,
      stock: 8,
      image: '/assets/images/sentry-bullet.jpg',
      highlights: ['4G mobile connectivity', 'Solar charging', 'Weather-resistant outdoor design'],
    },
  },
  {
    category: {
      name: 'NVR Systems',
      description: 'Network video recorders for storing and managing camera footage.',
    },
    product: {
      name: 'SecureLens Vault 8-Channel 4K NVR',
      sku: 'SL-VAULT-NVR-8CH-4K',
      description:
        'An 8-channel network video recorder for compatible IP cameras, with 4K display output, H.265 recording, and remote playback support.',
      price: 5999,
      compareAtPrice: 6999,
      stock: 7,
      image: '/assets/images/hero-cameras.jpg',
      highlights: ['Supports up to 8 IP cameras', '4K display output', 'H.265 video recording'],
    },
  },
  {
    category: {
      name: 'CCTV Kits',
      description: 'Matched camera and recorder bundles for complete security setups.',
    },
    product: {
      name: 'SecureLens Watchtower 4-Camera Kit',
      sku: 'SL-WATCHTOWER-4CAM-KIT',
      description:
        'A starter security bundle with four 4MP PoE cameras and an 8-channel recorder, designed for home or small-office installation. Storage drive sold separately.',
      price: 14999,
      compareAtPrice: 16999,
      stock: 4,
      image: '/assets/images/hero-cameras.jpg',
      highlights: ['Four 4MP PoE cameras', '8-channel recorder', 'Expandable camera system'],
    },
  },
  {
    category: {
      name: 'Smart Doorbells',
      description: 'Connected doorbell cameras for entryway alerts and two-way communication.',
    },
    product: {
      name: 'SecureLens EntryView 2K Smart Doorbell',
      sku: 'SL-ENTRYVIEW-2K',
      description:
        'A 2K Wi-Fi video doorbell with two-way talk, motion notifications, and a wide-angle view of the front entrance.',
      price: 2499,
      compareAtPrice: 2999,
      stock: 10,
      image: '/assets/images/airguard-wifi.jpg',
      highlights: ['2K video', 'Two-way talk', 'Motion alerts for your entryway'],
    },
  },
  {
    category: {
      name: 'Dome Cameras',
      description: 'Discreet dome cameras for indoor and covered spaces.',
    },
    product: {
      name: 'SecureLens Apex Dome Lite 4MP',
      sku: 'SL-APEX-DOME-LITE-4MP',
      description:
        'A compact 4MP dome camera for shops and home interiors, with infrared night vision, motion alerts, and a ceiling-mount design.',
      price: 1799,
      compareAtPrice: 2199,
      stock: 14,
      image: '/assets/images/apex-dome.jpg',
      highlights: ['4MP video', 'Infrared night vision', 'Compact ceiling-mount housing'],
    },
  },
  {
    category: {
      name: 'Bullet Cameras',
      description: 'Long-range cameras for perimeter and outdoor monitoring.',
    },
    product: {
      name: 'SecureLens Ranger Dual-Light 6MP Bullet',
      sku: 'SL-RANGER-BULLET-6MP',
      description:
        'A 6MP outdoor PoE bullet camera with infrared and white-light night modes, person detection, and an IP67-rated enclosure.',
      price: 3999,
      compareAtPrice: 4599,
      stock: 10,
      image: '/assets/images/sentry-bullet.jpg',
      highlights: ['6MP video', 'Dual-light night vision', 'IP67 weather protection'],
    },
  },
  {
    category: {
      name: 'PTZ Cameras',
      description: 'Pan-tilt-zoom cameras for wide areas and active monitoring.',
    },
    product: {
      name: 'SecureLens Vista Solar 4G PTZ 4MP',
      sku: 'SL-VISTA-SOLAR-4G-PTZ',
      description:
        'A solar-assisted 4G PTZ camera for remote sites, with 4MP video, pan-and-tilt coverage, motion alerts, and app-based viewing.',
      price: 7499,
      compareAtPrice: 8499,
      stock: 5,
      image: '/assets/images/horizon-ptz.jpg',
      highlights: ['4MP video', 'Solar-assisted 4G connectivity', 'Remote pan and tilt'],
    },
  },
  {
    category: {
      name: 'NVR Systems',
      description: 'Network video recorders for storing and managing camera footage.',
    },
    product: {
      name: 'SecureLens Vault 16-Channel 4K NVR',
      sku: 'SL-VAULT-NVR-16CH-4K',
      description:
        'A 16-channel network video recorder for growing security systems, with 4K display output, H.265 recording, and remote playback support.',
      price: 9499,
      compareAtPrice: 10999,
      stock: 4,
      image: '/assets/images/hero-cameras.jpg',
      highlights: ['Supports up to 16 IP cameras', '4K display output', 'H.265 video recording'],
    },
  },
  {
    category: {
      name: 'CCTV Kits',
      description: 'Matched camera and recorder bundles for complete security setups.',
    },
    product: {
      name: 'SecureLens HomeShield 2-Camera Kit',
      sku: 'SL-HOMESHIELD-2CAM-KIT',
      description:
        'A compact starter bundle with two 4MP PoE dome cameras and a network recorder for home or small-office monitoring. Storage drive sold separately.',
      price: 6999,
      compareAtPrice: 7999,
      stock: 6,
      image: '/assets/images/hero-cameras.jpg',
      highlights: [
        'Two 4MP PoE dome cameras',
        'Network recorder included',
        'Expandable camera system',
      ],
    },
  },
];

try {
  await connectDB();
  let categoriesCreated = 0;
  let productsCreated = 0;

  for (const item of catalog) {
    const slug = item.category.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    let category = await Category.findOne({ slug, isDeleted: false });
    if (!category) {
      category = await Category.create(item.category);
      categoriesCreated += 1;
    }

    const productSlug = item.product.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const existing = await Product.findOne({
      $or: [{ sku: item.product.sku }, { slug: productSlug }],
    });
    if (existing) continue;

    await withTransaction(async (session) => {
      const [product] = await Product.create(
        [
          {
            ...item.product,
            stock: 0,
            reservedStock: 0,
            category: category._id,
            images: [item.product.image],
            status: 'published',
          },
        ],
        { session },
      );

      if (item.product.stock > 0) {
        await adjustInventory({
          productId: product._id,
          type: 'opening',
          stockDelta: item.product.stock,
          idempotencyKey: `catalog-seed:${item.product.sku}:opening-v1`,
          reason: `Initial catalog stock for ${item.product.sku}`,
          session,
        });
      }
    });
    productsCreated += 1;
  }

  console.log(
    `Catalog ready. Added ${categoriesCreated} categories and ${productsCreated} sample products.`,
  );
  process.exit(0);
} catch (error) {
  console.error('Catalog setup failed:', error.message);
  process.exit(1);
}
