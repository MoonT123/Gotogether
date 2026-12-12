
import Illustration from './Illustration';

import { scene } from '../utils/illustrations';

export default function PrototypeFrame({
  title = 'GoTogether',
  children
}) {
  return (
    <div className="prototype-frame">

      <div className="hero">

        <Illustration
          html={scene()}
          className="scene-holder"
        />

        <div className="wrap">
          <h1>{title}</h1>

          {children}
        </div>

      </div>

    </div>
  );
}
