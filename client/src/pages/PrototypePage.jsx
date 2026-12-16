
import { scene } from '../utils/illustrations';

import Illustration from '../components/Illustration';

export default function PrototypePage() {
  return (
    <div className="hero">

      <Illustration
        html={scene()}
        className="scene-holder"
      />

      <div className="wrap">

        <h1>Bản thử nghiệm GoTogether</h1>

        <p>
          Khám phá địa điểm và cùng nhau lên kế hoạch cho những chuyến đi thú vị.
        </p>

        <a className="btn" href="#home">
          Về trang chủ
        </a>

      </div>

    </div>
  );
}
