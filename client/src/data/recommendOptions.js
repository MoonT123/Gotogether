// Chỉ gồm giá trị mà model biết (giá trị lạ bị API trả lỗi 400) VÀ có đủ quán gần trung tâm.
// Ví dụ "pizza", "phở" chỉ có 1 quán trong 5 km nên chọn vào danh sách không đổi.
// Thêm lựa chọn mới thì chạy lại test/recommend.test.js.
export const VENUE_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: 'café', label: 'Cà phê' },
  { value: 'restaurant', label: 'Nhà hàng' }
];

export const PREFERENCE_OPTIONS = [
  { value: 'hải sản', label: 'Hải sản' },
  { value: 'lẩu', label: 'Lẩu' },
  { value: 'nướng', label: 'Nướng' },
  { value: 'chay', label: 'Chay' },
  { value: 'vietnamese', label: 'Món Việt' },
  { value: 'japanese', label: 'Món Nhật' },
  { value: 'korean', label: 'Món Hàn' },
  { value: 'chinese', label: 'Món Hoa' }
];
