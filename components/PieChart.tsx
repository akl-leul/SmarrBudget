import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

type PieChartProps = {
  data: { value: number; color: string; label: string }[];
  size?: number;
};

export function PieChart({ data, size = 200 }: PieChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = size / 2;
  const strokeWidth = 40;
  const innerRadius = radius - strokeWidth / 2;
  const circumference = 2 * Math.PI * innerRadius;

  let currentAngle = -90;

  return (
    <Svg width={size} height={size}>
      <G rotation={0} origin={`${radius}, ${radius}`}>
        {data.map((item, index) => {
          const percentage = (item.value / total) * 100;
          const strokeDashoffset =
            circumference - (circumference * percentage) / 100;
          const rotation = currentAngle;
          currentAngle += (percentage / 100) * 360;

          return (
            <Circle
              key={index}
              cx={radius}
              cy={radius}
              r={innerRadius}
              stroke={item.color}
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              rotation={rotation}
              origin={`${radius}, ${radius}`}
              strokeLinecap="round"
            />
          );
        })}
      </G>
    </Svg>
  );
}
