// Sample content taken from the GoTogether.html prototype.
// Prices are stored in VND (the prototype shows them in thousands of VND).

export const CATEGORIES = [
  "Restaurants",
  "Coffee Shops",
  "Entertainment",
  "Amusement Parks",
  "Cinemas",
  "Outdoor Activities",
];

// [name, category, city, area, rating, reviewCount, minK, maxK, hours, description]
const RAW_PLACES = [
  ["The Honey Window", "Coffee Shops", "Ho Chi Minh City", "District 1", 4.8, 412, 45, 95, "07:30 – 22:30", "A sunny corner café with window seats for two, egg coffee and honey cakes baked each morning."],
  ["Lantern & Basil", "Restaurants", "Hanoi", "Hoan Kiem", 4.7, 356, 150, 350, "11:00 – 22:00", "Home-style northern dishes served under paper lanterns. Ask for the balcony table."],
  ["Moonbeam Cinema", "Cinemas", "Ho Chi Minh City", "District 3", 4.6, 289, 90, 180, "09:00 – 00:00", "A small cinema with couple sofas, classic romance nights and caramel popcorn."],
  ["Cloud Nine Fun Park", "Amusement Parks", "Da Nang", "Hai Chau", 4.5, 940, 200, 450, "15:00 – 22:30", "Ferris wheel, carousel and prize stalls. The wheel is prettiest right after sunset."],
  ["Pine Hill Picnic", "Outdoor Activities", "Da Lat", "Ward 3", 4.9, 198, 60, 150, "06:00 – 18:00", "Rent a basket and a blanket, then settle under the pines with a view over the valley."],
  ["Clay Together Studio", "Entertainment", "Hanoi", "Tay Ho", 4.8, 167, 180, 320, "09:00 – 21:00", "Shape two mugs side by side. The studio glazes them and has them ready in a week."],
  ["Little Tide Kitchen", "Restaurants", "Da Nang", "Son Tra", 4.4, 221, 120, 280, "10:00 – 22:00", "Fresh seafood a short walk from the beach, with open-air tables and a calm evening breeze."],
  ["Misty Morning Roastery", "Coffee Shops", "Da Lat", "Ward 1", 4.7, 503, 35, 80, "06:30 – 21:00", "Locally roasted beans, warm blankets on the terrace and fog rolling past at breakfast."],
  ["Riverside Bike Loop", "Outdoor Activities", "Ho Chi Minh City", "Thu Duc", 4.3, 132, 0, 70, "05:30 – 19:00", "An easy riverside route with tandem bikes for hire and sugarcane juice at the halfway point."],
  ["Melody Box Lounge", "Entertainment", "Ho Chi Minh City", "District 7", 4.2, 275, 100, 250, "12:00 – 23:30", "Private singing rooms for two, soft lights and a long list of duets."],
  ["Starlight Rooftop Screen", "Cinemas", "Hanoi", "Ba Dinh", 4.5, 144, 130, 220, "18:00 – 23:00", "Open-air films on a rooftop with bean bags, blankets and hot ginger tea."],
  ["Sunflower Wonderland", "Amusement Parks", "Ho Chi Minh City", "District 9", 4.1, 612, 250, 600, "09:00 – 18:00", "Gentle rides, flower gardens and plenty of photo corners for a full day out."],
];

export const PLACES = RAW_PLACES.map(([name, category, city, area, rating, reviews, minK, maxK, openingHours, description], i) => ({
  name,
  category,
  city,
  area,
  address: `${12 + i * 7} Sample Lane, ${area}, ${city}`,
  description,
  openingHours,
  priceMin: minK * 1000,
  priceMax: maxK * 1000,
  seedRating: rating,
  seedReviews: reviews,
}));

// stops: [startTime, placeId] — placeId is the 1-based position in PLACES above.
export const DATE_IDEAS = [
  { title: "Slow Sunday in Saigon", description: "A relaxed day with coffee, a river ride and a film.", stops: [["09:00", 1], ["16:00", 9], ["19:30", 3]] },
  { title: "Hanoi, hand in hand", description: "Make something together, then eat and watch the stars.", stops: [["14:00", 6], ["17:30", 2], ["20:00", 11]] },
  { title: "Misty Da Lat morning", description: "Fresh coffee first, pine trees after.", stops: [["07:30", 8], ["10:00", 5]] },
  { title: "Da Nang by the sea", description: "Seafood near the beach and a wheel ride at night.", stops: [["17:00", 7], ["19:30", 4]] },
];
