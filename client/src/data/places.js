export const RAW = [
  [
    'The Honey Window',
    'Coffee Shops',
    'Ho Chi Minh City',
    'District 1',
    4.8, 412, 45, 95,
    '07:30 – 22:30',
    'Quán cà phê ngập nắng với chỗ ngồi bên cửa sổ dành cho hai người, cà phê trứng và bánh mật ong nướng mỗi sáng.'
  ],
  [
    'Lantern & Basil',
    'Restaurants',
    'Hanoi',
    'Hoan Kiem',
    4.7, 356, 150, 350,
    '11:00 – 22:00',
    'Món ăn miền Bắc đậm vị nhà làm, phục vụ dưới ánh đèn lồng giấy. Hãy thử bàn ngoài ban công.'
  ],
  [
    'Moonbeam Cinema',
    'Cinemas',
    'Ho Chi Minh City',
    'District 3',
    4.6, 289, 90, 180,
    '09:00 – 00:00',
    'Rạp chiếu phim nhỏ với ghế sofa đôi, đêm phim tình cảm kinh điển và bỏng caramel.'
  ],
  [
    'Cloud Nine Fun Park',
    'Amusement Parks',
    'Da Nang',
    'Hai Chau',
    4.5, 940, 200, 450,
    '15:00 – 22:30',
    'Vòng quay khổng lồ, đu quay ngựa gỗ và các quầy trò chơi. Vòng quay đẹp nhất ngay sau hoàng hôn.'
  ],
  [
    'Pine Hill Picnic',
    'Outdoor Activities',
    'Da Lat',
    'Ward 3',
    4.9, 198, 60, 150,
    '06:00 – 18:00',
    'Thuê giỏ đồ ăn và tấm trải, rồi thư thả dưới rừng thông ngắm nhìn thung lũng.'
  ],
  [
    'Clay Together Studio',
    'Entertainment',
    'Hanoi',
    'Tay Ho',
    4.8, 167, 180, 320,
    '09:00 – 21:00',
    'Cùng nhau nặn hai chiếc cốc. Xưởng sẽ tráng men và hoàn thiện trong vòng một tuần.'
  ],
  [
    'Little Tide Kitchen',
    'Restaurants',
    'Da Nang',
    'Son Tra',
    4.4, 221, 120, 280,
    '10:00 – 22:00',
    'Hải sản tươi ngon cách bãi biển vài phút đi bộ, với bàn ngoài trời và làn gió chiều dịu nhẹ.'
  ],
  [
    'Misty Morning Roastery',
    'Coffee Shops',
    'Da Lat',
    'Ward 1',
    4.7, 503, 35, 80,
    '06:30 – 21:00',
    'Cà phê rang tại địa phương, chăn ấm trên sân hiên và sương mờ lững lờ buổi sớm.'
  ],
  [
    'Riverside Bike Loop',
    'Outdoor Activities',
    'Ho Chi Minh City',
    'Thu Duc',
    4.3, 132, 0, 70,
    '05:30 – 19:00',
    'Đường đạp xe ven sông dễ đi, có xe đạp đôi cho thuê và nước mía ở điểm dừng giữa chặng.'
  ],
  [
    'Melody Box Lounge',
    'Entertainment',
    'Ho Chi Minh City',
    'District 7',
    4.2, 275, 100, 250,
    '12:00 – 23:30',
    'Phòng hát riêng cho hai người, ánh đèn dịu và danh sách dài những bài song ca.'
  ],
  [
    'Starlight Rooftop Screen',
    'Cinemas',
    'Hanoi',
    'Ba Dinh',
    4.5, 144, 130, 220,
    '18:00 – 23:00',
    'Xem phim ngoài trời trên sân thượng với ghế lười, chăn ấm và trà gừng nóng.'
  ],
  [
    'Sunflower Wonderland',
    'Amusement Parks',
    'Ho Chi Minh City',
    'District 9',
    4.1, 612, 250, 600,
    '09:00 – 18:00',
    'Trò chơi nhẹ nhàng, vườn hoa và nhiều góc chụp ảnh cho một ngày vui trọn vẹn.'
  ]
];

export const PLACES = RAW.map(
  ([name, cat, city, area, rating, n, min, max, hours, desc], i) => ({
    id: i + 1,
    hidePrice: true,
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
    addr: `Đường mẫu ${12 + i * 7}, ${area}, ${city}`
  })
);

export const CITIES = [
  ...new Set(PLACES.map((place) => place.city))
];

export const PRICE_OPTIONS = [
  { value: '', label: 'Mọi mức giá' },
  { value: 'low', label: 'Dưới 100 nghìn' },
  { value: 'mid', label: '100 – 200 nghìn' },
  { value: 'high', label: 'Trên 200 nghìn' }
];

const CATEGORY_LABELS = {
  'Coffee Shops': 'Quán cà phê',
  Restaurants: 'Nhà hàng',
  Cinemas: 'Rạp chiếu phim',
  'Amusement Parks': 'Khu vui chơi',
  'Outdoor Activities': 'Hoạt động ngoài trời',
  Entertainment: 'Giải trí',
  café: 'Quán cà phê',
  restaurant: 'Nhà hàng',
  park: 'Công viên',
  museum: 'Bảo tàng',
  bar: 'Quán bar'
};

export const categoryLabel = (category) => CATEGORY_LABELS[category] || category;

const PLACE_LABELS = {
  'Ho Chi Minh City': 'Thành phố Hồ Chí Minh',
  Hanoi: 'Hà Nội',
  'Da Nang': 'Đà Nẵng',
  'Da Lat': 'Đà Lạt',
  'District 1': 'Quận 1',
  'District 3': 'Quận 3',
  'District 7': 'Quận 7',
  'District 9': 'Quận 9',
  'Hoan Kiem': 'Hoàn Kiếm',
  'Hai Chau': 'Hải Châu',
  'Ward 1': 'Phường 1',
  'Ward 3': 'Phường 3',
  'Tay Ho': 'Tây Hồ',
  'Son Tra': 'Sơn Trà',
  'Thu Duc': 'Thủ Đức',
  'Ba Dinh': 'Ba Đình'
};

export const placeLabel = (place) => PLACE_LABELS[place] || place;

export const priceOk = (place, key) => {
  if (!key) return true;
  if (!hasPrice(place)) return false; // chưa có giá thì không thể xếp vào mức nào

  if (key === 'low') return place.min < 100;

  if (key === 'mid') {
    return place.min >= 100 && place.min <= 200;
  }

  if (key === 'high') return place.min > 200;

  return true;
};

// Giá tính bằng nghìn đồng. min/max = 0 nghĩa là chưa có; minUnknown = true khi quán chưa có giá thấp nhất.
export const hasPrice = (place) => place.max > 0 || place.min > 0;

export const price = (place) => {
  const { min, max, minUnknown } = place;
  if (max > 0) {
    if (min > 0) return `${min}k – ${max}k ₫`;
    return minUnknown ? `đến ${max}k ₫` : `Miễn phí – ${max}k ₫`;
  }
  if (min > 0) return `từ ${min}k ₫`;
  return 'Chưa cập nhật giá';
};

export const stars = (rating) =>
  '★'.repeat(Math.round(rating)) +
  '☆'.repeat(5 - Math.round(rating));

export const SAMPLE_REVIEWS = [
  [
    'Khách mẫu A',
    5,
    'Chúng tôi ở lại lâu hơn dự định. Không gian ấm cúng, rất dễ trò chuyện.'
  ],
  [
    'Khách mẫu B',
    4,
    'Không khí rất dễ chịu. Cuối tuần nên đến sớm để chọn được chỗ đẹp.'
  ]
];

export const IDEAS = [
  [
    'Chủ nhật thong thả ở Sài Gòn',
    'Một ngày nhẹ nhàng với cà phê, đạp xe ven sông và xem phim.',
    [
      ['09:00', 1],
      ['16:00', 9],
      ['19:30', 3]
    ]
  ],
  [
    'Nắm tay nhau dạo Hà Nội',
    'Cùng làm một món đồ nhỏ, rồi dùng bữa và ngắm sao.',
    [
      ['14:00', 6],
      ['17:30', 2],
      ['20:00', 11]
    ]
  ],
  [
    'Sớm mai Đà Lạt mờ sương',
    'Thưởng thức cà phê thơm rồi dạo bước giữa rừng thông.',
    [
      ['07:30', 8],
      ['10:00', 5]
    ]
  ],
  [
    'Đêm biển Đà Nẵng',
    'Thưởng thức hải sản gần bãi biển rồi ngắm thành phố từ vòng quay đêm.',
    [
      ['17:00', 7],
      ['19:30', 4]
    ]
  ]
];