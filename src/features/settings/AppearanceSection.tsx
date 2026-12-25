import { PalettePicker } from '@/features/theme/PalettePicker';
import { SettingsSection } from './SettingsSection';

export function AppearanceSection() {
  return (
    <SettingsSection title="Appearance" description="Saved on this device. Friends keep their own.">
      <PalettePicker />
    </SettingsSection>
  );
}
