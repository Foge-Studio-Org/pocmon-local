interface LoadingScreenProps {
  theme?: 'light' | 'dark';
}

export function LoadingScreen({ theme = 'light' }: LoadingScreenProps): JSX.Element {
  return (
    <main
      role="status"
      aria-label="Loading Pocmon"
      className={`reserve-loading-screen ${theme === 'dark' ? 'reserve-loading-dark' : 'reserve-loading-light'}`}
    >
      <span className="reserve-loading-mark">
        <span aria-hidden="true" className="reserve-loading-spinner" />
        <img src="/pocmon.svg" alt="" className="reserve-loading-logo" />
      </span>
    </main>
  );
}
