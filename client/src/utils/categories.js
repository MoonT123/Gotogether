import {
  Beef,
  Beer,
  CakeSlice,
  Clapperboard,
  Coffee,
  CupSoda,
  Drumstick,
  FerrisWheel,
  Fish,
  Flame,
  Gamepad2,
  Leaf,
  MapPin,
  Pizza,
  Salad,
  Soup,
  Trees,
  UtensilsCrossed,
  Wine
} from 'lucide-react';

/**
 * Six categories used by the app. `field`, `shape` and `dots` are the three
 * inks of the print-style cover that stands in for a place without a photo.
 */
export const CAT_META = {
  'Coffee Shops': {
    icon: Coffee,
    hint: 'Ngồi lâu, trò chuyện thoải mái',
    field: '#f0a869',
    shape: '#fbd9a8',
    dots: '#8a3f1f'
  },
  Restaurants: {
    icon: UtensilsCrossed,
    hint: 'Bữa tối cho hai người',
    field: '#e5456b',
    shape: '#ffc9b8',
    dots: '#7a0f33'
  },
  Cinemas: {
    icon: Clapperboard,
    hint: 'Hai ghế cạnh nhau',
    field: '#3d3b94',
    shape: '#f5b02e',
    dots: '#a9a7ff'
  },
  'Amusement Parks': {
    icon: FerrisWheel,
    hint: 'Một ngày thật vui',
    field: '#1fa89a',
    shape: '#ffe27a',
    dots: '#075e55'
  },
  'Outdoor Activities': {
    icon: Trees,
    hint: 'Dạo bước, hít thở',
    field: '#4f9d5d',
    shape: '#e6f6b0',
    dots: '#1f5a2c'
  },
  Entertainment: {
    icon: Gamepad2,
    hint: 'Chơi cùng nhau',
    field: '#9b4dca',
    shape: '#ffc4e6',
    dots: '#511a78'
  }
};

export const CATS = Object.keys(CAT_META);

const FALLBACK = {
  icon: MapPin,
  hint: '',
  field: '#5b5f97',
  shape: '#dfe1ff',
  dots: '#262a63'
};

const ALIASES = {
  café: 'Coffee Shops',
  restaurant: 'Restaurants',
  park: 'Outdoor Activities',
  museum: 'Entertainment',
  bar: 'Entertainment'
};

export const metaFor = (category) =>
  CAT_META[category] || CAT_META[ALIASES[category]] || FALLBACK;

// First match wins. Looks at the name and the description (category + cuisine tags).
const DISH_ICONS = [
  [/hải sản|seafood|cua |ghẹ|ốc |tôm/i, Fish],
  [/lẩu|hot ?pot|phở|bún|hủ tiếu|mì |cháo/i, Soup],
  [/nướng|bbq|yakiniku|nướng/i, Flame],
  [/chay|vegan|vegetarian/i, Leaf],
  [/bít tết|steak|bò /i, Beef],
  [/pizza|ý\b|italia/i, Pizza],
  [/gà |chicken/i, Drumstick],
  [/trà sữa|bubble|matcha|sinh tố|nước ép/i, CupSoda],
  [/bar\b|pub|cocktail|rượu|wine/i, Wine],
  [/bia|beer|craft/i, Beer],
  [/bánh|bakery|dessert|kem|tiramisu/i, CakeSlice],
  [/salad|healthy|ăn nhẹ/i, Salad]
];

/** The icon on a place's cover: the dish when we can tell, otherwise the category. */
export function iconFor(place) {
  const text = `${place.name || ''} ${place.desc || ''}`;
  if (place.cat === 'Restaurants' || place.cat === 'Coffee Shops') {
    for (const [pattern, icon] of DISH_ICONS) {
      if (pattern.test(text)) {
        // A café that mostly serves cake or tea keeps its dish icon; plain "cà phê" stays a cup.
        return icon;
      }
    }
  }
  return metaFor(place.cat).icon;
}
