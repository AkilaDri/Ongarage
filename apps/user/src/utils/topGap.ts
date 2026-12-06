import { Platform } from 'react-native';

/**
 * The space above a blue page header's first row, under the phone's own status bar.
 * On a phone the status bar's height comes from the device (the SafeAreaView in App.tsx), so only a small design gap is added here.
 * The browser has no status bar, so the preview keeps the old 46 px to look like a phone.
 */
export const TOP_GAP = Platform.OS === 'web' ? 46 : 12;
