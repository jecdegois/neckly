import * as Haptics from 'expo-haptics';
import { useTherapy } from '@/context/TherapyContext';

/**
 * Returns a function that triggers haptic feedback
 * only when the user has enabled it in settings.
 */
export function useHaptic() {
  const { settings } = useTherapy();

  const light = () => {
    if (settings.hapticFeedback) {
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
    }
  };

  const medium = () => {
    if (settings.hapticFeedback) {
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
    }
  };

  const heavy = () => {
    if (settings.hapticFeedback) {
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); } catch {}
    }
  };

  const success = () => {
    if (settings.hapticFeedback) {
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
    }
  };

  const warning = () => {
    if (settings.hapticFeedback) {
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); } catch {}
    }
  };

  return { light, medium, heavy, success, warning };
}
