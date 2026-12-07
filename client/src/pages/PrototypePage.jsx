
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

        <h1>GoTogether prototype</h1>

        <p>
          Explore places and plan little adventures together.
        </p>

        <a className="btn" href="#home">
          Back to Home
        </a>

      </div>

    </div>
  );
}
