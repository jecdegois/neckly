import { useTherapy } from '@/context/TherapyContext';
import { dark, light, ColorPalette } from '@/constants/colors';

export function useColors(): ColorPalette {
  const { settings } = useTherapy();
  return settings.darkMode ? dark : light;
}
