<<<<<<< HEAD
=======
export const RAW = [
  [
    'The Honey Window',
    'Coffee Shops',
    'Ho Chi Minh City',
    'District 1',
    4.8, 412, 45, 95,
    '07:30 – 22:30',
    'A sunny corner café with window seats for two, egg coffee and honey cakes baked each morning.'
  ],
  [
    'Lantern & Basil',
    'Restaurants',
    'Hanoi',
    'Hoan Kiem',
    4.7, 356, 150, 350,
    '11:00 – 22:00',
    'Home-style northern dishes served under paper lanterns. Ask for the balcony table.'
  ],
  [
    'Moonbeam Cinema',
    'Cinemas',
    'Ho Chi Minh City',
    'District 3',
    4.6, 289, 90, 180,
    '09:00 – 00:00',
    'A small cinema with couple sofas, classic romance nights and caramel popcorn.'
  ],
  [
    'Cloud Nine Fun Park',
    'Amusement Parks',
    'Da Nang',
    'Hai Chau',
    4.5, 940, 200, 450,
    '15:00 – 22:30',
    'Ferris wheel, carousel and prize stalls. The wheel is prettiest right after sunset.'
  ],
  [
    'Pine Hill Picnic',
    'Outdoor Activities',
    'Da Lat',
    'Ward 3',
    4.9, 198, 60, 150,
    '06:00 – 18:00',
    'Rent a basket and a blanket, then settle under the pines with a view over the valley.'
  ],
  [
    'Clay Together Studio',
    'Entertainment',
    'Hanoi',
    'Tay Ho',
    4.8, 167, 180, 320,
    '09:00 – 21:00',
    'Shape two mugs side by side. The studio glazes them and has them ready in a week.'
  ],
  [
    'Little Tide Kitchen',
    'Restaurants',
    'Da Nang',
    'Son Tra',
    4.4, 221, 120, 280,
    '10:00 – 22:00',
    'Fresh seafood a short walk from the beach, with open-air tables and a calm evening breeze.'
  ],
  [
    'Misty Morning Roastery',
    'Coffee Shops',
    'Da Lat',
    'Ward 1',
    4.7, 503, 35, 80,
    '06:30 – 21:00',
    'Locally roasted beans, warm blankets on the terrace and fog rolling past at breakfast.'
  ],
  [
    'Riverside Bike Loop',
    'Outdoor Activities',
    'Ho Chi Minh City',
    'Thu Duc',
    4.3, 132, 0, 70,
    '05:30 – 19:00',
    'An easy riverside route with tandem bikes for hire and sugarcane juice at the halfway point.'
  ],
  [
    'Melody Box Lounge',
    'Entertainment',
    'Ho Chi Minh City',
    'District 7',
    4.2, 275, 100, 250,
    '12:00 – 23:30',
    'Private singing rooms for two, soft lights and a long list of duets.'
  ],
  [
    'Starlight Rooftop Screen',
    'Cinemas',
    'Hanoi',
    'Ba Dinh',
    4.5, 144, 130, 220,
    '18:00 – 23:00',
    'Open-air films on a rooftop with bean bags, blankets and hot ginger tea.'
  ],
  [
    'Sunflower Wonderland',
    'Amusement Parks',
    'Ho Chi Minh City',
    'District 9',
    4.1, 612, 250, 600,
    '09:00 – 18:00',
    'Gentle rides, flower gardens and plenty of photo corners for a full day out.'
  ]
];

export const PLACES = RAW.map(
  ([name, cat, city, area, rating, n, min, max, hours, desc], i) => ({
    id: i + 1,
    name,
    cat,
    city,
    area,
    rating,
    n,
    min,
    max,
    hours,
    desc,
    addr: `${12 + i * 7} Sample Lane, ${area}, ${city}`
  })
);

export const CITIES = [
  ...new Set(PLACES.map((place) => place.city))
];

>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
export const PRICE_OPTIONS = [
  { value: '', label: 'Any price' },
  { value: 'low', label: 'Under 100k' },
  { value: 'mid', label: '100k – 200k' },
  { value: 'high', label: 'Over 200k' }
];

<<<<<<< HEAD
export const price = (place) => {
  if (place?.min == null || place?.max == null) return 'Price unavailable';
  return `${place.min ? place.min + 'k' : 'Free'} – ${place.max}k ₫`;
};

export const stars = (rating) => {
  const rounded = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
};
=======
export const priceOk = (place, key) => {
  if (!key) return true;

  if (key === 'low') return place.min < 100;

  if (key === 'mid') {
    return place.min >= 100 && place.min <= 200;
  }

  if (key === 'high') return place.min > 200;

  return true;
};

export const price = (place) =>
  place.max
    ? `${place.min ? place.min + 'k' : 'Free'} – ${place.max}k ₫`
    : 'Price not listed';

export const stars = (rating) =>
  '★'.repeat(Math.round(rating)) +
  '☆'.repeat(5 - Math.round(rating));

export const SAMPLE_REVIEWS = [
  [
    'Sample guest A',
    5,
    'We stayed much longer than planned. Cozy and easy to talk.'
  ],
  [
    'Sample guest B',
    4,
    'Lovely atmosphere. Go early on weekends to get a good spot.'
  ]
];

export const IDEAS = [
  [
    'Slow Sunday in Saigon',
    'A relaxed day with coffee, a river ride and a film.',
    [
      ['09:00', 1],
      ['16:00', 9],
      ['19:30', 3]
    ]
  ],
  [
    'Hanoi, hand in hand',
    'Make something together, then eat and watch the stars.',
    [
      ['14:00', 6],
      ['17:30', 2],
      ['20:00', 11]
    ]
  ],
  [
    'Misty Da Lat morning',
    'Fresh coffee first, pine trees after.',
    [
      ['07:30', 8],
      ['10:00', 5]
    ]
  ],
  [
    'Da Nang by the sea',
    'Seafood near the beach and a wheel ride at night.',
    [
      ['17:00', 7],
      ['19:30', 4]
    ]
  ]
];
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
