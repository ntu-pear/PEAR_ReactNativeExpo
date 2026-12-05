import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';
import { profileHero } from 'app/config/theme';

const CANVAS_WIDTH = 281;
const CANVAS_HEIGHT = 210;

// Decorative background for the patient identity card: soft circle top-right,
// teal plus top-left, a heartbeat line and a heart. Only the top band of the
// card holds shapes, so the drawing is a 281 x 210 canvas pinned to the top.
// The card is measured and the drawing sized to its exact width, so the shapes
// reach both edges and are never cropped; the card's own fill covers the rest.
export default function ProfileHeroBackground() {
  const [width, setWidth] = useState(0);
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <Svg
          width={width}
          height={(width * CANVAS_HEIGHT) / CANVAS_WIDTH}
          viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
        >
          <Circle cx={262} cy={28} r={92} fill={profileHero.circle} />
          <Rect x={21} y={33} width={24} height={8} fill={profileHero.plus} />
          <Rect x={29} y={25} width={8} height={24} fill={profileHero.plus} />
          <Polyline
            points="0,148 80,148 91,128 107,168 121,138 131,148 281,148"
            fill="none"
            stroke={profileHero.line}
            strokeWidth={3}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Path
            d="M46 202 C34 193 28 186 28 178 C28 171 33 167 39 167 C42 167 45 169 46 172 C47 169 50 167 53 167 C59 167 64 171 64 178 C64 186 58 193 46 202 Z"
            fill={profileHero.heart}
          />
        </Svg>
      ) : null}
    </View>
  );
}
