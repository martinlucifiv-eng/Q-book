// Pure presentational splash — safe to render on the server and as a router pending fallback.
export function Splash({ id }: { id?: string }) {
  return (
    <div id={id} className="q-splash" role="status" aria-label="Loading Q">
      <div className="q-splash-inner">
        <span className="q-splash-mark" aria-hidden>
          Q
        </span>
        <div className="q-splash-bubbles" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <p className="q-splash-hint">Find · Compare · Book</p>
      </div>
    </div>
  );
}
