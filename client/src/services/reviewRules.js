// Cùng luật với backend: phải đăng nhập bằng tài khoản người dùng, mỗi người một review cho mỗi quán.
export const myReviewOf = (user, reviews) =>
  user ? reviews.find((review) => review.author?.id === user.id) ?? null : null;

export const canReview = (user, reviews) =>
  Boolean(user) && user.role !== 'admin' && !myReviewOf(user, reviews);
