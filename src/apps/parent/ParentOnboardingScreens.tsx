import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import './parent.css';

export function ParentOnboardingOneScreen() {
  const navigate = useNavigate();

  return (
    <div className="parent-theme parent-onboarding">
      <div className="parent-onboarding__top">
        <p className="parent-onboarding__brand">cini / for parents</p>
        <p className="parent-onboarding__step">01 / 02</p>
      </div>

      <motion.div
        className="parent-onboarding__art"
        initial={{ scale: 0.98, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
      >
        <img
          src="/assets/parent/onboarding-care-close.svg"
          alt="Parent holding baby"
          width={365}
          height={354}
        />
      </motion.div>

      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.52, ease: 'easeOut' }}
      >
        <h1 className="parent-onboarding__title">
          Care starts with
          <br />a little connection.
        </h1>
        <p className="parent-onboarding__desc">
          Stay close to your baby’s everyday care, even when life gets busy.
        </p>

        <div className="parent-progress-dots" aria-hidden="true">
          <span className="parent-dot parent-dot--active" />
          <span className="parent-dot" />
        </div>

        <div className="parent-onboarding__footer">
          <button
            type="button"
            className="parent-skip-btn"
            onClick={() => navigate('/parent/sign-in')}
          >
            Skip
          </button>
          <button
            type="button"
            className="parent-next-btn"
            aria-label="Next onboarding step"
            onClick={() => navigate('/parent/onboarding-2')}
          >
            <img src="/assets/parent/arrow-white.svg" alt="" width={24} height={24} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function ParentOnboardingTwoScreen() {
  const navigate = useNavigate();

  return (
    <div className="parent-theme parent-onboarding">
      <div className="parent-onboarding__top">
        <p className="parent-onboarding__brand">cini / for parents</p>
        <p className="parent-onboarding__step">02 / 02</p>
      </div>

      <motion.div
        className="parent-onboarding__art"
        initial={{ scale: 0.98, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
      >
        {/* Layered SVG composition matching Figma P03 Connected Care illustration */}
        <div style={{ position: 'relative', width: 365, height: 354 }}>
          <img
            src="/assets/parent/p03/frame.svg"
            alt="Connected diaper sensor and parent phone"
            width={365}
            height={354}
            style={{ position: 'absolute', inset: 0 }}
          />
          <img
            src="/assets/parent/p03/vector.svg"
            alt=""
            style={{ position: 'absolute', inset: '86.05% 45.15% 5% 19.9%' }}
          />
          <img
            src="/assets/parent/p03/vector1.svg"
            alt=""
            style={{ position: 'absolute', inset: '40.79% 39.05% 5% 12.18%' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: '40.26% 38.78% 4.47% 11.73%',
              WebkitMaskImage: 'url("/assets/parent/p03/overshirt-mask.svg")',
              maskImage: 'url("/assets/parent/p03/overshirt-mask.svg")',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
            }}
          >
            <img src="/assets/parent/p03/overshirt-checks.svg" alt="" />
          </div>
          <img src="/assets/parent/p03/vector2.svg" alt="" style={{ position: 'absolute', inset: '43.16% 52.3% 12.91% 32.14%' }} />
          <img src="/assets/parent/p03/vector3.svg" alt="" style={{ position: 'absolute', inset: '32.11% 55.61% 52.37% 29.08%' }} />
          <img src="/assets/parent/p03/vector4.svg" alt="" style={{ position: 'absolute', inset: '40.79% 51.02% 47.11% 26.79%' }} />
          <img src="/assets/parent/p03/vector5.svg" alt="" style={{ position: 'absolute', inset: '15.94% 51.51% 60.11% 28%' }} />
          <img src="/assets/parent/p03/vector6.svg" alt="" style={{ position: 'absolute', inset: '11.87% 53.63% 70.79% 27.36%' }} />
          <img src="/assets/parent/p03/vector7.svg" alt="" style={{ position: 'absolute', inset: '24.74% 54.85% 64.61% 29.59%' }} />
          <img src="/assets/parent/p03/vector8.svg" alt="" style={{ position: 'absolute', inset: '27.11% 55.92% 70.79% 42.91%' }} />
          <img src="/assets/parent/p03/vector9.svg" alt="" style={{ position: 'absolute', inset: '54.21% 54.59% 23.68% 19.9%' }} />
          <img src="/assets/parent/p03/vector10.svg" alt="" style={{ position: 'absolute', inset: '58.68% 37.5% 28.42% 51.53%' }} />
          <img src="/assets/parent/p03/phone.svg" alt="" style={{ position: 'absolute', inset: '50.26% 34.55% 36.05% 52.89%' }} />
          <img src="/assets/parent/p03/parent-hand.svg" alt="" style={{ position: 'absolute', inset: '60.98% 40.26% 28.16% 42.35%' }} />
          <img src="/assets/parent/p03/diaper-sensor.svg" alt="" style={{ position: 'absolute', inset: '16.84% 11.48% 63.16% 64.29%' }} />
          <img src="/assets/parent/p03/connection.svg" alt="" style={{ position: 'absolute', inset: '38.42% 16.84% 55% 78.57%' }} />
          <img src="/assets/parent/p03/confirmation.svg" alt="" style={{ position: 'absolute', inset: '44.21% 6.89% 42.63% 80.36%' }} />
        </div>
      </motion.div>

      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.52, ease: 'easeOut' }}
      >
        <h1 className="parent-onboarding__title">
          Small updates.
          <br />
          More peace of mind.
        </h1>
        <p className="parent-onboarding__desc">
          Connect your diaper sensor and keep your family’s care moments together.
        </p>

        <div className="parent-progress-dots" aria-hidden="true">
          <span className="parent-dot" />
          <span className="parent-dot parent-dot--active" />
        </div>

        <div className="parent-onboarding__footer">
          <button
            type="button"
            className="parent-skip-btn"
            onClick={() => navigate('/parent/sign-in')}
          >
            Skip
          </button>
          <button
            type="button"
            className="parent-next-btn"
            aria-label="Continue to parent sign in"
            onClick={() => navigate('/parent/sign-in')}
          >
            <img src="/assets/parent/arrow-white.svg" alt="" width={24} height={24} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

