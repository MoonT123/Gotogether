import { withTransaction } from "../config/db.js";

/**
 * Clearly labelled demo accounts used only to populate the 12 fictional prototype places.
 * These accounts have no password and use the reserved .invalid domain, so nobody can sign in.
 */
export const DEMO_REVIEWERS = [
  { name: "Minh Anh (Demo)", email: "demo-reviewer-01@seed.gotogether.invalid" },
  { name: "Gia Huy (Demo)", email: "demo-reviewer-02@seed.gotogether.invalid" },
  { name: "Thảo Vy (Demo)", email: "demo-reviewer-03@seed.gotogether.invalid" },
  { name: "Quốc Bảo (Demo)", email: "demo-reviewer-04@seed.gotogether.invalid" },
  { name: "Khánh Linh (Demo)", email: "demo-reviewer-05@seed.gotogether.invalid" },
  { name: "Tuấn Kiệt (Demo)", email: "demo-reviewer-06@seed.gotogether.invalid" },
  { name: "Ngọc Hà (Demo)", email: "demo-reviewer-07@seed.gotogether.invalid" },
  { name: "Đức Minh (Demo)", email: "demo-reviewer-08@seed.gotogether.invalid" },
];

// Exactly eight sample comments per fictional place. Each tuple is [rating, comment].
// These are illustrative UI content, not reviews collected from real customers.
export const DEMO_REVIEWS = {
  "The Honey Window": [
    [5, "Cà phê thơm, bánh mật ong vừa ngọt và không gian cạnh cửa sổ rất dễ chịu."],
    [5, "Một góc nhỏ yên tĩnh để trò chuyện. Nhân viên cũng rất thân thiện."],
    [4, "Đồ uống ngon, chỗ ngồi xinh. Cuối tuần hơi đông nên nên đến sớm."],
    [5, "Egg coffee khá đặc biệt, bánh mới và hợp để đi cùng bạn bè."],
    [5, "Ánh sáng đẹp, nhạc nhẹ và có nhiều góc ngồi cho hai người."],
    [4, "Không gian ấm cúng, giá hơi cao một chút nhưng trải nghiệm ổn."],
    [5, "Mình thích nhất bàn cạnh cửa sổ. Sẽ quay lại vào dịp gần nhất."],
    [5, "Địa điểm phù hợp cho một buổi hẹn cà phê nhẹ nhàng."],
  ],
  "Lantern & Basil": [
    [5, "Món ăn đậm vị, trình bày đẹp và không gian đèn lồng rất ấm áp."],
    [5, "Phần ăn vừa đủ, nhân viên tư vấn món khá nhiệt tình."],
    [4, "Đồ ăn ngon, ban công thoáng. Nên đặt bàn trước vào buổi tối."],
    [5, "Một nơi phù hợp để ăn tối và trò chuyện cùng gia đình."],
    [4, "Hương vị dễ ăn, phục vụ ổn. Món lên hơi chậm lúc đông khách."],
    [5, "Không gian đẹp hơn vào buổi tối, đồ ăn cũng rất vừa miệng."],
    [5, "Mình thích cách quán giữ không khí ấm cúng và riêng tư."],
    [4, "Trải nghiệm tốt, sẽ cân nhắc quay lại để thử thêm món khác."],
  ],
  "Moonbeam Cinema": [
    [5, "Ghế đôi thoải mái, âm thanh rõ và phòng chiếu khá sạch."],
    [4, "Bắp rang ngon, nhân viên hướng dẫn nhanh. Nên đến sớm chọn chỗ."],
    [5, "Một buổi xem phim dễ chịu, đặc biệt thích khu ghế sofa."],
    [5, "Không gian nhỏ nhưng ấm cúng, phù hợp đi xem phim cùng người thân."],
    [4, "Màn hình ổn, điều hòa hơi lạnh nên nhớ mang áo khoác."],
    [5, "Đặt vé thuận tiện và khu vực chờ khá dễ thương."],
    [5, "Âm thanh tốt, ghế ngồi thoải mái. Sẽ quay lại."],
    [4, "Trải nghiệm tốt so với một buổi xem phim thư giãn."],
  ],
  "Cloud Nine Fun Park": [
    [5, "Vòng quay đẹp nhất lúc chiều tối, có nhiều trò để trải nghiệm."],
    [4, "Không gian rộng, khá vui. Cuối tuần xếp hàng hơi lâu."],
    [5, "Đi cùng nhóm bạn rất hợp, nhiều góc chụp ảnh đẹp."],
    [5, "Buổi tối có đèn trang trí nên khung cảnh rất nổi bật."],
    [4, "Có nhiều hoạt động nhẹ nhàng, phù hợp cho một buổi đi chơi."],
    [5, "Nhân viên hướng dẫn rõ ràng, khu vui chơi được giữ khá sạch."],
    [4, "Giá một vài trò hơi cao nhưng nhìn chung đáng trải nghiệm."],
    [5, "Một lựa chọn thú vị để đổi không khí vào cuối tuần."],
  ],
  "Pine Hill Picnic": [
    [5, "Không khí trong lành, view đồi thông rất đẹp và yên bình."],
    [5, "Thuê giỏ picnic tiện lợi, nhân viên hướng dẫn nhiệt tình."],
    [5, "Buổi sáng có sương rất đẹp, phù hợp để thư giãn."],
    [4, "Cảnh đẹp và khá yên tĩnh, đường đi có đoạn hơi dốc."],
    [5, "Một nơi lý tưởng để ngồi đọc sách và tận hưởng thiên nhiên."],
    [5, "Chăn và giỏ được chuẩn bị gọn gàng, trải nghiệm dễ chịu."],
    [4, "Nên xem dự báo thời tiết trước khi đi để có buổi picnic trọn vẹn."],
    [5, "Mình rất thích không gian xanh và cảm giác thoát khỏi phố đông."],
  ],
  "Clay Together Studio": [
    [5, "Buổi làm gốm vui hơn mong đợi, hướng dẫn viên rất kiên nhẫn."],
    [5, "Có thể tự tay làm món đồ đôi, trải nghiệm khá đáng nhớ."],
    [4, "Không gian sáng tạo, dụng cụ đầy đủ. Nên đặt lịch trước."],
    [5, "Nhân viên hướng dẫn từng bước nên người mới cũng dễ làm."],
    [5, "Một hoạt động thú vị hơn đi cà phê thông thường."],
    [4, "Thời gian làm khá nhanh, mong có thêm nhiều mẫu để chọn."],
    [5, "Rất thích thành phẩm sau khi hoàn thiện và nung men."],
    [5, "Phù hợp cho cặp đôi hoặc nhóm bạn muốn thử điều mới."],
  ],
  "Little Tide Kitchen": [
    [5, "Hải sản tươi, món ăn lên nóng và khu vực ngoài trời thoáng."],
    [4, "Đồ ăn ổn, vị trí gần biển rất tiện. Buổi tối khá đông."],
    [5, "Nhân viên thân thiện và gợi ý món phù hợp với số người."],
    [4, "Không gian mát, món ăn vừa miệng. Giá ở mức có thể chấp nhận."],
    [5, "Ngồi ngoài trời nghe gió biển rất dễ chịu."],
    [5, "Món ăn được trình bày đẹp, phục vụ khá nhanh."],
    [4, "Nên đặt bàn trước nếu đi vào khung giờ ăn tối."],
    [5, "Một địa điểm hay để kết hợp ăn tối và đi dạo biển."],
  ],
  "Misty Morning Roastery": [
    [5, "Cà phê rang thơm, sân hiên có view sương rất chill."],
    [5, "Buổi sáng se lạnh, có chăn và đồ uống nóng rất hợp."],
    [4, "Cà phê ngon, không gian yên tĩnh. Chỗ ngồi đẹp thường kín sớm."],
    [5, "Mùi cà phê dễ chịu, nhân viên giới thiệu hạt khá kỹ."],
    [5, "Một nơi tuyệt vời để bắt đầu ngày mới ở Đà Lạt."],
    [4, "Không gian đẹp và đồ uống ổn, đường vào hơi khó tìm lần đầu."],
    [5, "Thích nhất góc sân hiên nhìn ra thung lũng."],
    [5, "Rất hợp để nghỉ ngơi, đọc sách và trò chuyện nhẹ nhàng."],
  ],
  "Riverside Bike Loop": [
    [5, "Đường ven sông thoáng, đạp xe buổi sáng rất dễ chịu."],
    [4, "Lộ trình nhẹ nhàng, phù hợp đi cùng bạn bè. Nhớ mang nước."],
    [5, "Thuê xe tandem khá vui, đoạn giữa có chỗ dừng chân tiện lợi."],
    [4, "Cảnh đẹp và ít áp lực, một vài đoạn cần chú ý người đi bộ."],
    [5, "Hoạt động ngoài trời thú vị, đặc biệt vào sáng sớm."],
    [5, "Có thể vừa vận động vừa ngắm cảnh, rất đáng thử."],
    [4, "Nên chọn ngày nắng nhẹ để có trải nghiệm tốt hơn."],
    [5, "Một cách đơn giản để dành thời gian chất lượng cùng nhau."],
  ],
  "Melody Box Lounge": [
    [5, "Phòng riêng sạch sẽ, danh sách bài hát khá đa dạng."],
    [4, "Âm thanh ổn, ánh sáng đẹp. Đồ uống cần chờ thêm một chút."],
    [5, "Đi hát cùng nhóm bạn rất vui, nhân viên hỗ trợ nhanh."],
    [4, "Không gian riêng tư, phù hợp cho buổi tối muốn đổi hoạt động."],
    [5, "Micro dễ dùng và phòng được cách âm khá tốt."],
    [4, "Có nhiều bài song ca, mong cập nhật thêm nhạc mới."],
    [5, "Đặt phòng thuận tiện, trải nghiệm nhìn chung rất ổn."],
    [5, "Một lựa chọn vui vẻ cho buổi hẹn cuối tuần."],
  ],
  "Starlight Rooftop Screen": [
    [5, "Xem phim ngoài trời rất thú vị, gió mát và không gian đẹp."],
    [4, "Ghế lười thoải mái, nên mang áo khoác khi xem phim muộn."],
    [5, "Đồ uống nóng hợp với không khí buổi tối trên sân thượng."],
    [5, "Màn chiếu rõ, khung cảnh thành phố tạo cảm giác rất riêng."],
    [4, "Trải nghiệm mới lạ, chỉ cần kiểm tra thời tiết trước khi đặt."],
    [5, "Một buổi tối thư giãn, nhân viên sắp xếp chỗ ngồi tốt."],
    [4, "Không gian đẹp, âm thanh có thể hơi nhỏ khi ngoài trời nhiều gió."],
    [5, "Rất phù hợp cho một buổi hẹn khác với rạp phim thông thường."],
  ],
  "Sunflower Wonderland": [
    [5, "Vườn hoa nhiều màu sắc, có nhiều góc chụp hình đẹp."],
    [4, "Khuôn viên rộng, phù hợp đi cả ngày. Nên chuẩn bị nón."],
    [5, "Nhiều trò nhẹ nhàng và hoạt động phù hợp cho gia đình."],
    [4, "Cảnh quan đẹp, một số khu vực nắng khá gắt vào buổi trưa."],
    [5, "Có nhiều góc nghỉ chân, nhân viên hướng dẫn khá nhiệt tình."],
    [4, "Trải nghiệm ổn, nên đi sớm để tham quan được nhiều khu."],
    [5, "Vườn hoa được chăm sóc đẹp, chụp ảnh rất thích."],
    [4, "Một địa điểm vui chơi phù hợp cho ngày nghỉ cuối tuần."],
  ],
};

/**
 * Adds eight visible demo reviews to each fictional prototype place, once per database.
 * Existing reviews are never overwritten; catalogue places are deliberately excluded.
 * Returns the number of inserted reviews.
 */
export function seedDemoReviewsIfMissing(db) {
  const markerEmail = DEMO_REVIEWERS[0].email;
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(markerEmail)) return 0;

  const placeNames = Object.keys(DEMO_REVIEWS);
  const places = db.prepare(
    `SELECT id, name FROM places
      WHERE place_key IS NULL AND name IN (${placeNames.map(() => "?").join(", ")})`
  ).all(...placeNames);
  if (!places.length) return 0;

  let inserted = 0;
  withTransaction(db, () => {
    // Recheck after taking the write lock so two simultaneous starts cannot duplicate the seed.
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(markerEmail)) return;

    const addReviewer = db.prepare(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, NULL, 'user') ON CONFLICT(email) DO NOTHING`
    );
    const reviewerIds = DEMO_REVIEWERS.map((reviewer) => {
      addReviewer.run(reviewer.name, reviewer.email);
      return db.prepare("SELECT id FROM users WHERE email = ?").get(reviewer.email).id;
    });

    const hasReviews = db.prepare("SELECT 1 FROM reviews WHERE place_id = ? LIMIT 1");
    const addReview = db.prepare(
      "INSERT INTO reviews (place_id, user_id, rating, comment) VALUES (?, ?, ?, ?)"
    );

    for (const place of places) {
      // Preserve any review already written by an actual user on this place.
      if (hasReviews.get(place.id)) continue;
      const rows = DEMO_REVIEWS[place.name];
      rows.forEach(([rating, comment], index) => {
        addReview.run(place.id, reviewerIds[index], rating, comment);
        inserted += 1;
      });
    }
  });

  return inserted;
}
