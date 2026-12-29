import { useNavigate } from 'react-router-dom';
import { PillButton } from '../../components/primitives';
import './parent.css';
import { t } from '../../i18n';

export function ParentSplashScreen() {
  const navigate = useNavigate();

  return (
    <div className="parent-theme parent-splash">
      <div />
      <div>
        <h1 className="parent-splash__wordmark">Smart Diaper</h1>
        <p className="parent-splash__tagline">{t('Closer to every little moment.')}</p>
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        <PillButton
          variant="parent-outline"
          size="lg"
          onClick={() => navigate('/parent/onboarding-1')}
        >
          {t('Continue')}
        </PillButton>
        <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#101117' }}>
          {t('FOR PARENTS')}
        </p>
      </div>
    </div>
  );
}
