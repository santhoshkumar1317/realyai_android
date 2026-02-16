import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface PlayIconProps {
  width?: number;
  height?: number;
  color?: string;
}

const PlayIcon: React.FC<PlayIconProps> = ({ 
  width = 24, 
  height = 24, 
  color = '#FFFFFF' 
}) => {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8 5.14v13.72L19 12L8 5.14z"
        fill={color}
      />
    </Svg>
  );
};

export default PlayIcon;
