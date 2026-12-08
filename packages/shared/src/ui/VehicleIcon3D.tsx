import React from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType, type StyleProp, type TextStyle } from 'react-native';

// A side photo for each vehicle type, cut out on one 4:3 canvas and standing on the same ground line.
export const VEHICLE_PHOTOS: Record<string, ImageSourcePropType> = {
  Sedan: require('../../assets/vehicles/sedan.png'),
  Hatchback: require('../../assets/vehicles/hatchback.png'),
  SUV: require('../../assets/vehicles/suv.png'),
  Van: require('../../assets/vehicles/van.png'),
  Pickup: require('../../assets/vehicles/pickup.png'),
  Motorbike: require('../../assets/vehicles/motorbike.png'),
  'Three-wheeler': require('../../assets/vehicles/three-wheeler.png'),
  Bus: require('../../assets/vehicles/bus.png'),
  Lorry: require('../../assets/vehicles/lorry.png'),
};

/** The picture of a vehicle of the given type (`VEHICLE_TYPES` id), `size` wide. */
export const VehicleIcon3D: React.FC<{ type: string; size?: number }> = ({ type, size = 32 }) => (
  <Image source={VEHICLE_PHOTOS[type] ?? VEHICLE_PHOTOS.Sedan} style={{ width: size, height: size * 0.75 }} resizeMode="contain" />
);

/** The vehicle's picture followed by text on one line (the vehicle's name, plate...), taking the same style as a Text. */
export const VehicleLabel: React.FC<{ type: string; style?: StyleProp<TextStyle>; numberOfLines?: number; /** Something after the text on the same line (a tag by a name). */ tail?: React.ReactNode; children?: React.ReactNode }> = ({ type, style, numberOfLines, tail, children }) => {
  const fontSize = (StyleSheet.flatten(style) as TextStyle | undefined)?.fontSize ?? 12;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
      <VehicleIcon3D type={type} size={Math.round(fontSize * 1.9)} />
      <Text style={[style, { flexShrink: 1 }]} numberOfLines={numberOfLines}>
        {children}
      </Text>
      {tail}
    </View>
  );
};
