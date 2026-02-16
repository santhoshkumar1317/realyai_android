import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ArrowRightProps {
  width?: number;
  height?: number;
  color?: string;
}

const ArrowRight: React.FC<ArrowRightProps> = ({
  width = 24,
  height = 24,
  color = '#000',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 5L16 12L9 19"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export default ArrowRight;