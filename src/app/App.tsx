import { Component, useMemo, useState, type ReactNode } from 'react';
import { FlightContext } from '@engine/core/FlightContext';
import { ViewportControlStore } from '@engine/core/viewport-controls';
import { TelemetryStore } from '@engine/core/telemetry';
import { useUi } from '@/i18n/LanguageProvider';
import { useStageBridge } from './use-stage-bridge';

function Recovery({
  unsupported = false,
  error = null,
}: {
  unsupported?: boolean;
  error?: Error | null;
}) {
  const { t } = useUi();
  return (
    <main className="recovery">
      <img src={import.meta.env.BASE_URL + 'tailfin.svg'} width={64} height={64} alt="Tailfin" />
      <h1>{unsupported ? t('app.unsupported') : t('app.interrupted')}</h1>
      <p>{unsupported ? t('app.requirements') : t('app.recover')}</p>
      {error ? (
        <pre
          style={{
            maxWidth: '90vw',
            overflowX: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontSize: '0.75rem',
            opacity: 0.8,
            padding: '0.5rem 0.75rem',
            borderRadius: '0.5rem',
            background: 'rgba(255, 255, 255, 0.08)',
          }}
        >
          {error.name && error.name !== 'Error' ? `${error.name}: ` : ''}
          {error.message || String(error)}
        </pre>
      ) : null}
      <a href={location.href}>{t('app.reload')}</a>
    </main>
  );
}

class FlightBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }
  override render() {
    return this.state.error ? <Recovery error={this.state.error} /> : this.props.children;
  }
}

const query = new URLSearchParams(location.search);
const cleanCaptureMode = query.get('clean') === '1' || query.get('hud') === '0';

export function App({ children }: { children: ReactNode }) {
  const [viewportControls] = useState(() => new ViewportControlStore());
  const [telemetry] = useState(() => new TelemetryStore());
  const [hudVisible, setHudVisible] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const { isFullscreen, toggleFullscreen } = useStageBridge({
    viewportControls,
    telemetry,
    setControlsOpen,
    setHudVisible,
  });
  const runtime = useMemo(
    () => ({
      viewportControls,
      telemetry,
      chrome: {
        controlsOpen,
        hudVisible,
        cleanCaptureMode,
        isFullscreen,
        setControlsOpen,
        setHudVisible,
        toggleFullscreen,
      },
    }),
    [viewportControls, telemetry, controlsOpen, hudVisible, isFullscreen, toggleFullscreen],
  );

  if (!('gpu' in navigator)) return <Recovery unsupported />;
  return (
    <FlightContext.Provider value={runtime}>
      <FlightBoundary>{children}</FlightBoundary>
    </FlightContext.Provider>
  );
}
