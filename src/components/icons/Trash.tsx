import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface TrashProps {
    width?: number;
    height?: number;
    color?: string;
}

const Trash: React.FC<TrashProps> = ({
    width = 24,
    height = 24,
    color = '#000',
}) => (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
        <Path
            d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

export default Trash;
