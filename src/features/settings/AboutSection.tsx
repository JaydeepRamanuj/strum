/** Which build this device runs, so a phone can be checked against the latest deploy. */
export function AboutSection() {
  const built = new Date(__BUILD_TIME__);
  const builtText = Number.isNaN(built.getTime())
    ? __BUILD_TIME__
    : built.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section aria-labelledby="about-heading">
      <h2 id="about-heading" className="text-lg font-semibold">
        About
      </h2>
      <p className="mt-3 text-sm text-muted">
        Strum version <span className="font-mono text-fg">{__APP_VERSION__}</span> · built{' '}
        {builtText}
      </p>
    </section>
  );
}
