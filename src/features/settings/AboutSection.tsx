import { SettingsSection } from './SettingsSection';

/** Which build this device runs, so a phone can be checked against the latest deploy. */
export function AboutSection() {
  const built = new Date(__BUILD_TIME__);
  const builtText = Number.isNaN(built.getTime())
    ? __BUILD_TIME__
    : built.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <SettingsSection title="About">
      <p className="text-muted">
        Strum version <span className="text-fg">{__APP_VERSION__}</span>, built {builtText}
      </p>
    </SettingsSection>
  );
}
