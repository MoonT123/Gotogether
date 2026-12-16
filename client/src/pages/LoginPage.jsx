import { useEffect, useRef, useState } from 'react';
import { isValidEmail } from '../services/authService.js';
import { forgotPassword, resetPassword } from '../services/api.js';
import { Heart, MapPin, Sparkles } from 'lucide-react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function LoginPage({ register, onLogin, onGoogleLogin, notify }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('form');
  const [notice, setNotice] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef(null);
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '', dob: '', gender: 'Prefer not to say'
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const initialize = () => {
      if (!window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          setBusy(true); setError('');
          try {
            const user = await onGoogleLogin(credential);
            notify(`Chào mừng ${user.name}!`);
            window.location.hash = 'profile';
          } catch (err) {
            setError(err.message || 'Không thể đăng nhập bằng Google.');
          } finally { setBusy(false); }
        }
      });
      if (googleButtonRef.current) {
        googleButtonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(320, googleButtonRef.current.parentElement.clientWidth), // vừa màn hình điện thoại
          logo_alignment: 'left'
        });
      }
      setGoogleReady(true);
    };
    if (window.google?.accounts?.id) { initialize(); return; }
    const script = document.querySelector('script[data-google-identity]') || document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client?hl=vi';
    script.async = true; script.defer = true; script.dataset.googleIdentity = 'true';
    script.onload = initialize;
    if (!script.parentNode) document.head.appendChild(script);
  }, [register, onGoogleLogin, notify]);

  const change = (e) => setForm((current) => ({ ...current, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault(); setError('');
    const message = register && !form.name.trim() ? 'Vui lòng nhập họ tên.'
      : !isValidEmail(form.email) ? 'Vui lòng nhập địa chỉ email hợp lệ.'
      : form.password.length < 8 ? 'Mật khẩu cần có ít nhất 8 ký tự.'
      : register && form.password !== form.confirm ? 'Hai mật khẩu không khớp.' : '';
    if (message) { setError(message); return; }
    setBusy(true);
    try {
      const user = await onLogin({
        name: form.name.trim(), email: form.email.trim(), password: form.password,
        confirmPassword: form.confirm, dateOfBirth: form.dob || undefined,
        gender: form.gender || undefined
      }, register);
      notify(`${register ? 'Tạo tài khoản thành công. Chào mừng' : 'Chào mừng'} ${user.name}!`);
      window.location.hash = 'profile';
    } catch (err) {
      setError(err.message || 'Không thể đăng nhập. Vui lòng thử lại.');
    } finally { setBusy(false); }
  }

  async function requestReset(e) {
    e.preventDefault(); setError(''); setNotice('');
    if (!isValidEmail(resetEmail)) { setError('Vui lòng nhập địa chỉ email hợp lệ.'); return; }
    setBusy(true);
    try {
      const result = await forgotPassword(resetEmail);
      const token = result?.data?.devResetToken;
      if (token) {
        setResetToken(token); setMode('reset');
        setNotice('Mã đặt lại mật khẩu thử nghiệm đã được tạo. Hãy sao chép mã vào ô bên dưới.');
      } else {
        setNotice('Yêu cầu đã được tiếp nhận. Hệ thống chưa cấu hình gửi email đặt lại mật khẩu.');
      }
    } catch (err) { setError(err.message || 'Không thể gửi yêu cầu đặt lại mật khẩu.'); }
    finally { setBusy(false); }
  }

  async function completeReset(e) {
    e.preventDefault(); setError('');
    if (!resetToken.trim() || newPassword.length < 8) { setError('Vui lòng nhập mã hợp lệ và mật khẩu có ít nhất 8 ký tự.'); return; }
    setBusy(true);
    try {
      await resetPassword(resetToken.trim(), newPassword);
      const user = await onLogin({ email: resetEmail, password: newPassword }, false);
      notify(`Đã đặt lại mật khẩu. Chào mừng ${user.name}!`);
      window.location.hash = 'profile';
    } catch (err) { setError(err.message || 'Đặt lại mật khẩu không thành công.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="auth">
      <aside className="auth-aside">
        <div>
          <h2>Lưu nơi hai bạn thích, lên kế hoạch cho buổi hẹn tiếp theo.</h2>

          <ul>
            <li><Heart size={20} aria-hidden="true" />Lưu địa điểm yêu thích vào tài khoản</li>
            <li><Sparkles size={20} aria-hidden="true" />Nhận gợi ý theo sở thích và vị trí</li>
            <li><MapPin size={20} aria-hidden="true" />Chấm điểm và nhận xét sau mỗi buổi hẹn</li>
          </ul>
        </div>
      </aside>

      <div className="auth-main">
        <form className="card" onSubmit={mode === 'form' ? submit : mode === 'forgot' ? requestReset : completeReset} noValidate>
          <div className="center">
            <h2>
              {mode === 'forgot' ? 'Đặt lại mật khẩu' : mode === 'reset' ? 'Tạo mật khẩu mới' : register ? 'Bắt đầu một hành trình mới' : 'Chào mừng bạn đến với GoTogether!'}
            </h2>
            <p className="muted">
              {mode === 'form' ? (register ? 'Mở ra thêm nhiều khoảnh khắc đáng nhớ.' : 'Buổi hẹn đáng nhớ tiếp theo bắt đầu từ đây.') : 'Chúng tôi sẽ giúp bạn truy cập lại tài khoản.'}
            </p>
          </div>

          {mode === 'form' && <>
            {register && <label>Họ và tên<input name="name" value={form.name} onChange={change} placeholder="Ví dụ: Linh Nguyễn" autoComplete="name" /></label>}
            <label>Email<input name="email" type="email" value={form.email} onChange={change} placeholder="ban@example.com" autoComplete="email" /></label>
            <label>Mật khẩu<input name="password" type="password" value={form.password} onChange={change} placeholder="Ít nhất 8 ký tự" autoComplete={register ? 'new-password' : 'current-password'} /></label>
            {register ? <>
              <label>Xác nhận mật khẩu<input name="confirm" type="password" value={form.confirm} onChange={change} placeholder="Nhập lại mật khẩu" autoComplete="new-password" /></label>
              <div className="two">
                <label>Ngày sinh (không bắt buộc)<input name="dob" type="date" value={form.dob} onChange={change} /></label>
                <label>Giới tính (không bắt buộc)<select name="gender" value={form.gender} onChange={change}><option value="Prefer not to say">Không muốn tiết lộ</option><option value="Female">Nữ</option><option value="Male">Nam</option><option value="Other">Khác</option></select></label>
              </div>
            </> : <button type="button" className="link" style={{ justifySelf: 'end', fontSize: 13 }} onClick={() => { setMode('forgot'); setResetEmail(form.email); setError(''); }}>Quên mật khẩu?</button>}
            <div className="err" role="alert">{error}</div>
            <button className="btn" disabled={busy}>{busy ? 'Vui lòng chờ…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
            {(GOOGLE_CLIENT_ID || import.meta.env.DEV) && (
              <div className="center muted">{register ? 'hoặc đăng ký bằng' : 'hoặc tiếp tục bằng'}</div>
            )}
            {GOOGLE_CLIENT_ID ? (
              <div className="google-signin" aria-label="Tiếp tục bằng Google">
                <div ref={googleButtonRef} />
                {!googleReady && <p className="center muted" style={{ fontSize: 12 }}>Đang tải đăng nhập Google…</p>}
              </div>
            ) : import.meta.env.DEV && (
              <p className="center muted" style={{ fontSize: 12 }}>Chưa cấu hình đăng nhập Google. Hãy thêm OAuth Client ID vào client/.env và server/.env.</p>
            )}
            <p className="center">{register ? <>Đã có tài khoản? <a className="link" href="#login">Đăng nhập</a></> : <>Chưa có tài khoản? <a className="link" href="#register">Đăng ký</a></>}</p>
          </>}

          {mode === 'forgot' && <>
            <label>Email<input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="ban@example.com" /></label>
            {notice && <p className="muted" role="status">{notice}</p>}
            <div className="err" role="alert">{error}</div>
            <button className="btn" disabled={busy}>{busy ? 'Vui lòng chờ…' : 'Gửi hướng dẫn đặt lại mật khẩu'}</button>
            <button type="button" className="btn ghost" onClick={() => { setMode('form'); setError(''); }}>Quay lại đăng nhập</button>
          </>}

          {mode === 'reset' && <>
            {notice && <p className="muted" role="status">{notice}</p>}
            <label>Mã đặt lại mật khẩu<input value={resetToken} onChange={(e) => setResetToken(e.target.value)} autoComplete="one-time-code" /></label>
            <label>Mật khẩu mới<input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>
            <div className="err" role="alert">{error}</div>
            <button className="btn" disabled={busy}>{busy ? 'Vui lòng chờ…' : 'Đặt lại mật khẩu'}</button>
            <button type="button" className="btn ghost" onClick={() => { setMode('form'); setError(''); }}>Quay lại đăng nhập</button>
          </>}

          <p className="center"><a className="link" href="#admin">Đăng nhập quản trị</a></p>
          <p className="center muted" style={{ fontSize: 12 }}>Mật khẩu được gửi an toàn đến máy chủ xác thực GoTogether và không lưu trong dữ liệu hồ sơ trên trình duyệt.</p>
        </form>
      </div>
    </div>
  );
}
