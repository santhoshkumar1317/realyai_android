import React from 'react';
import Svg, { Rect } from 'react-native-svg';

interface PauseIconProps {
  width?: number;
  height?: number;
  color?: string;
}

const PauseIcon: React.FC<PauseIconProps> = ({ 
  width = 24, 
  height = 24, 
  color = '#FFFFFF' 
}) => {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
      <Rect x="6" y="4" width="4" height="16" fill={color} rx="1" />
      <Rect x="14" y="4" width="4" height="16" fill={color} rx="1" />
    </Svg>
  );
};

export default PauseIcon;
