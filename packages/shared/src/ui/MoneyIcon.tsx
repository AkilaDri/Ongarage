import React from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

/**
 * A price, written the Sri Lankan way by `money()` ("රු. 14,500"), with no money picture beside it: the sign already says what it is.
 * `icon` and `iconSize` are still accepted from older call sites and do nothing.
 */
export const MoneyText: React.FC<{ style?: StyleProp<TextStyle>; iconSize?: number; icon?: boolean; children: React.ReactNode }> = ({ style, children }) => <Text style={style}>{children}</Text>;
