// The API stores the date ideas in English; the UI shows them in Vietnamese.
export const IDEA_TRANSLATIONS = {
  'Slow Sunday in Saigon': ['Chủ nhật thong thả ở Sài Gòn', 'Một ngày nhẹ nhàng với cà phê, đạp xe ven sông và xem phim.'],
  'Hanoi, hand in hand': ['Nắm tay nhau dạo Hà Nội', 'Cùng làm một món đồ nhỏ, rồi dùng bữa và ngắm sao.'],
  'Misty Da Lat morning': ['Sớm mai Đà Lạt mờ sương', 'Thưởng thức cà phê thơm rồi dạo bước giữa rừng thông.'],
  'Da Nang by the sea': ['Đêm biển Đà Nẵng', 'Thưởng thức hải sản gần bãi biển rồi ngắm thành phố từ vòng quay đêm.']
};

export const ideaTitle = (idea) => IDEA_TRANSLATIONS[idea.title]?.[0] || idea.title;
export const ideaText = (idea) => IDEA_TRANSLATIONS[idea.title]?.[1] || idea.description;
