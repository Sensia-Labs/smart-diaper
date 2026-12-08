import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { PillButton } from '../../components/primitives';
import './parent.css';

export function ParentSplashScreen() {
  const navigate = useNavigate();

  return (
    <div className="parent-theme parent-splash">
      <div />
      <motion.div
        initial={{ y: 12, opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.52, ease: 'easeOut' }}
      >
        <motion.h1
          className="parent-splash__wordmark"
          initial={{ scale: 0.92 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
        >
          cini
        </motion.h1>
        <p className="parent-splash__tagline">Closer to every little moment.</p>
      </motion.div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        <PillButton
          variant="parent-outline"
          size="lg"
          onClick={() => navigate('/parent/onboarding-1')}
        >
          Continue
        </PillButton>
        <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#101117' }}>
          FOR PARENTS
        </p>
      </div>
    </div>
  );
}

