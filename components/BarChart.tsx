import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type BarChartProps = {
  data: { label: string; value: number; color: string }[];
  maxValue?: number;
  height?: number;
};

export function BarChart({ data, maxValue, height = 200 }: BarChartProps) {
  const max = maxValue || Math.max(...data.map((item) => item.value));

  return (
    <View style={[styles.container, { height }]}>
      {data.map((item, index) => {
        const barHeight = (item.value / max) * (height - 40);

        return (
          <View key={index} style={styles.barContainer}>
            <View
              style={[
                styles.bar,
                { height: barHeight, backgroundColor: item.color },
              ]}
            />
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingBottom: 30,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  bar: {
    width: '100%',
    maxWidth: 40,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    minHeight: 4,
  },
  label: {
    fontSize: 10,
    marginTop: 8,
    textAlign: 'center',
  },
});
