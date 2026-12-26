import React, { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton, FONTS, pickPhotos, SOS_CONDITION_SIDES, themedStyles } from '@ongarage/shared';

/** The longest edge a condition photo needs; a full-size picture costs memory a small phone does not have. */
const WANTED_WIDTH = 1280;

/** The smallest of the camera's sizes that is still wide enough ("1600x1200" style; other names are ignored). */
const fittingSize = (sizes: string[]) =>
  sizes
    .map((s) => ({ s, width: Math.max(...s.split('x').map(Number)) }))
    .filter((x) => x.width >= WANTED_WIDTH)
    .sort((a, b) => a.width - b.width)[0]?.s;

/**
 * The camera inside the app: opening the phone's own camera app let Android close
 * OnGarage on a small phone, and the live job was lost.
 */
export const SosCamera: React.FC<{ side: number; onShot: (uri: string) => void; onClose: () => void }> = ({ side, onShot, onClose }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [size, setSize] = useState<string>();
  const [failed, setFailed] = useState(false);

  const onReady = () => {
    setReady(true);
    void camera.current
      ?.getAvailablePictureSizesAsync()
      .then((sizes) => setSize(fittingSize(sizes)))
      .catch(() => {});
  };

  const shoot = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const shot = await camera.current?.takePictureAsync({ quality: 0.6 });
      if (shot?.uri) onShot(shot.uri);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const fromGallery = () => void pickPhotos(1, 'library').then((p) => p[0] && onShot(p[0]));

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaView style={styles.screen}>
        <View style={styles.head}>
          <Text style={styles.title}>{`${SOS_CONDITION_SIDES[side]} පැත්ත`}</Text>
          <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close camera">
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>
        {permission?.granted ? (
          <CameraView ref={camera} style={styles.view} facing="back" pictureSize={size} onCameraReady={onReady} />
        ) : (
          <View style={[styles.view, styles.ask]}>
            <Text style={styles.text}>ඡායාරූප ගැනීමට කැමරාවට අවසර දෙන්න. අවසර නොලැබේ නම් Phone Settings වලින් දෙන්න.</Text>
            <ActionButton label="අවසර දෙන්න" variant="primary" onPress={() => void requestPermission()} />
          </View>
        )}
        {failed && <Text style={styles.text}>ඡායාරූපය ගත නොහැකි විය. නැවත උත්සාහ කරන්න.</Text>}
        <View style={styles.foot}>
          <Pressable style={styles.gallery} onPress={fromGallery} accessibilityRole="button" accessibilityLabel="Choose from gallery">
            <Text style={styles.text}>ගැලරිය</Text>
          </Pressable>
          <Pressable style={[styles.shutter, (!ready || busy) && styles.shutterOff]} onPress={() => void shoot()} disabled={!ready || busy} accessibilityRole="button" accessibilityLabel="Take photo">
            <View style={styles.shutterDot} />
          </Pressable>
          <View style={styles.gallery} />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

// A camera screen is black in either theme.
const styles = themedStyles(
  () =>
    StyleSheet.create({
      screen: { flex: 1, backgroundColor: '#000000' },
      head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
      title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: '#ffffff' },
      close: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
      closeText: { fontSize: 20, lineHeight: 28, color: '#ffffff' },
      view: { flex: 1 },
      ask: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
      text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#ffffff', textAlign: 'center' },
      foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
      gallery: { width: 72, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
      shutter: { width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
      shutterOff: { opacity: 0.4 },
      shutterDot: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#ffffff' },
    }),
  { exactType: true }
);
