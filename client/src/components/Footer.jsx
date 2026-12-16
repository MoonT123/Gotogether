import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>
            Chọn nơi hẹn hò nhanh hơn: quán thật, điểm số thật, gợi ý theo vị
            trí của hai bạn.
          </p>
        </div>

        <div>
          <h4>Khám phá</h4>
          <a href="#explore">Tất cả địa điểm</a>
          <a href="#ideas">Ý tưởng hẹn hò</a>
          <a href="#favorites">Đã lưu</a>
        </div>

        <div>
          <h4>Tài khoản</h4>
          <a href="#login">Đăng nhập</a>
          <a href="#register">Tạo tài khoản</a>
          <a href="#profile">Hồ sơ của bạn</a>
        </div>
      </div>

      <div className="wrap footer-base">
        <span>© 2026 GoTogether</span>
        <span>Bản đồ và chỉ đường do Vietmap cung cấp.</span>
      </div>
    </footer>
  );
}
