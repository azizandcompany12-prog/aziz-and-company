import { StoreReview } from '../types';

export const STARTER_REVIEWS: StoreReview[] = [
  {
    id: 'starter-rev-1',
    authorName: 'Farhan Siddiqui',
    area: 'Shamsher Gunj',
    rating: 5,
    orderType: 'Function & Event Supply',
    comment:
      'Ordered all kirana and basmati rice bags for my sister’s wedding reception. Rates were genuinely wholesale, sealed packs arrived on time, and not a single item was short.',
    createdAt: '2026-12-18T11:30:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-rev-2',
    authorName: 'Syeda Ayesha',
    area: 'Jahanuma',
    rating: 5,
    orderType: 'Daily Kirana',
    comment:
      'Our family has been buying monthly ration from Aziz&co. since years. Being able to order online and get free doorstep delivery within 5 km makes it so easy now.',
    createdAt: '2026-12-20T09:15:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-rev-3',
    authorName: 'Mohammed Imran',
    area: 'Tolichowki',
    rating: 5,
    orderType: 'Dry Fruits',
    comment:
      'Fresh California almonds, crunchy kaju, and soft Ajwa dates. Much better quality and pricing than supermarket packets. Packed neatly with proper bill.',
    createdAt: '2026-12-21T16:40:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-rev-4',
    authorName: 'Lakshmi Narayan',
    area: 'Santosh Nagar',
    rating: 4,
    orderType: 'Wholesale Order',
    comment:
      'Good rates on cooking oil tins, toor dal, and sugar bags. Delivery took slightly longer during evening rush, otherwise service and quality are top class.',
    createdAt: '2026-12-23T14:20:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-rev-5',
    authorName: 'Zainab Fatima',
    area: 'Falaknuma',
    rating: 5,
    orderType: 'Daily Kirana',
    comment:
      'I just uploaded a photo of my handwritten ration list and their scanner added almost everything cleanly. Saved me 20 minutes of typing!',
    createdAt: '2026-12-25T10:05:00.000Z',
    isStarter: true,
  },
  {
    id: 'starter-rev-6',
    authorName: 'Ramesh Agarwal',
    area: 'Attapur',
    rating: 5,
    orderType: 'Function & Event Supply',
    comment:
      'Reliable Hyderabad supplier for catering and big family functions. Polite staff on call and accurate GST invoice on every order.',
    createdAt: '2026-12-26T18:10:00.000Z',
    isStarter: true,
  },
];

export const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Want to add or change items',
  'Wrong delivery address or phone',
  'Delivery time does not work',
  'Changed my mind',
  'Other',
] as const;

export const ORDER_REVIEW_TYPES: StoreReview['orderType'][] = [
  'Daily Kirana',
  'Dry Fruits',
  'Function & Event Supply',
  'Wholesale Order',
];
