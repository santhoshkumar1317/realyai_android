import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ShareIconProps {
  width?: number;
  height?: number;
  color?: string;
}

const ShareIcon: React.FC<ShareIconProps> = ({ 
  width = 24, 
  height = 24, 
  color = '#FFFFFF' 
}) => {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
      {/* Share arrow pointing up and right */}
      <Path
        d="M16 5L19 8M19 8L16 11M19 8H9C5.68629 8 3 10.6863 3 14C3 17.3137 5.68629 20 9 20H11"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export default ShareIcon;
