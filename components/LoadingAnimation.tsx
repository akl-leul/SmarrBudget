import { useTheme } from '@/contexts/ThemeContext'; // Assumed existing path
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

interface LoadingAnimationProps {
  type?: 'dots' | 'pulse' | 'skeleton' | 'spinner' | 'wave';
  size?: 'small' | 'medium' | 'large';
  color?: string;
}

export const LoadingAnimation: React.FC<LoadingAnimationProps> = ({
  type = 'dots',
  size = 'medium',
  color,
}) => {
  const { colors } = useTheme();
  // Create a pool of animated values to use for staggered animations (max 5 for wave)
  const animatedValues = useRef(
    [...Array(5)].map(() => new Animated.Value(0))
  ).current;
  
  // A separate value specifically for continuous rotation (spinner)
  const rotateValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Reset values when type changes
    animatedValues.forEach(val => val.setValue(0));
    rotateValue.setValue(0);

    let animation: Animated.CompositeAnimation;

    const createStaggeredLoop = (
      targets: Animated.Value[],
      duration: number,
      staggerDelay: number
    ) => {
      const animations = targets.map((val) =>
        Animated.sequence([
          Animated.timing(val, {
            toValue: 1,
            duration: duration / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: duration / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      return Animated.loop(
        Animated.stagger(staggerDelay, animations)
      );
    };

    switch (type) {
      case 'dots':
        // Staggered bouncing effect
        animation = createStaggeredLoop(animatedValues.slice(0, 3), 600, 150);
        break;

      case 'wave':
        // Staggered scaling effect
        animation = createStaggeredLoop(animatedValues, 800, 100);
        break;

      case 'pulse':
        // Heartbeat / Ripple effect
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(animatedValues[0], {
              toValue: 1,
              duration: 1000,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(animatedValues[0], {
              toValue: 0,
              duration: 1000,
              easing: Easing.in(Easing.ease),
              useNativeDriver: true,
            }),
          ])
        );
        break;

      case 'spinner':
        // Continuous rotation
        animation = Animated.loop(
          Animated.timing(rotateValue, {
            toValue: 1,
            duration: 1200,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1), // Material Design ease
            useNativeDriver: true,
          })
        );
        break;

      case 'skeleton':
        // Shimmer effect (Translate X)
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(animatedValues[0], {
              toValue: 1,
              duration: 1200,
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.delay(300),
          ])
        );
        break;
    }

    if (animation) animation.start();

    return () => {
      if (animation) animation.stop();
    };
  }, [type, animatedValues, rotateValue]);

  const getSize = (): number => {
    switch (size) {
      case 'small': return 20;
      case 'large': return 48;
      default: return 32;
    }
  };

  const baseColor = color || colors.primary;
  const sizeValue = getSize();

  const renderLoadingType = () => {
    switch (type) {
      case 'dots':
        const dotSize = sizeValue * 0.3;
        return (
          <View style={styles.rowContainer}>
            {[0, 1, 2].map((i) => (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  {
                    width: dotSize,
                    height: dotSize,
                    backgroundColor: baseColor,
                    marginHorizontal: dotSize * 0.3,
                    opacity: animatedValues[i].interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0.4, 1, 0.4],
                    }),
                    transform: [
                      {
                        translateY: animatedValues[i].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, -sizeValue * 0.4],
                        }),
                      },
                    ],
                  },
                ]}
              />
            ))}
          </View>
        );

      case 'pulse':
        return (
          <View style={[styles.centered, { width: sizeValue, height: sizeValue }]}>
            {/* Ripple Ring */}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                styles.circle,
                {
                  backgroundColor: baseColor,
                  opacity: animatedValues[0].interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 0],
                  }),
                  transform: [
                    {
                      scale: animatedValues[0].interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1.8],
                      }),
                    },
                  ],
                },
              ]}
            />
            {/* Core Dot */}
            <View
              style={[
                styles.circle,
                {
                  width: sizeValue,
                  height: sizeValue,
                  backgroundColor: baseColor,
                },
              ]}
            />
          </View>
        );

      case 'spinner':
        const strokeWidth = Math.max(3, sizeValue * 0.12);
        return (
          <View style={{ width: sizeValue, height: sizeValue }}>
             {/* Background track */}
            <View
              style={[
                styles.spinnerTrack,
                {
                  borderColor: baseColor,
                  opacity: 0.2,
                  borderWidth: strokeWidth,
                  borderRadius: sizeValue / 2,
                },
              ]}
            />
            {/* Rotating Arc */}
            <Animated.View
              style={[
                styles.spinnerArc,
                {
                  borderColor: baseColor,
                  borderTopColor: 'transparent',
                  borderWidth: strokeWidth,
                  borderRadius: sizeValue / 2,
                  transform: [
                    {
                      rotate: rotateValue.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg'],
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>
        );

      case 'wave':
        const barWidth = sizeValue * 0.15;
        return (
          <View style={styles.rowContainer}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Animated.View
                key={i}
                style={[
                  styles.bar,
                  {
                    width: barWidth,
                    height: sizeValue,
                    backgroundColor: baseColor,
                    marginHorizontal: 2,
                    transform: [
                      {
                        scaleY: animatedValues[i].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.4, 1.0],
                        }),
                      },
                    ],
                    opacity: animatedValues[i].interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 1],
                    }),
                  },
                ]}
              />
            ))}
          </View>
        );

      case 'skeleton':
        return (
          <View
            style={[
              styles.skeletonContainer,
              {
                width: screenWidth * 0.6,
                height: sizeValue,
                backgroundColor: colors.border || '#E0E0E0', // Fallback color
              },
            ]}
          >
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: colors.background,
                  opacity: 0.5,
                  transform: [
                    {
                      translateX: animatedValues[0].interpolate({
                        inputRange: [0, 1],
                        outputRange: [-screenWidth * 0.6, screenWidth * 0.6],
                      }),
                    },
                  ],
                },
              ]}
            >
              {/* Optional: Add a LinearGradient here if available in project for true shimmer */}
              <View style={{ flex:1, backgroundColor: 'rgba(255,255,255,0.6)' }} />
            </Animated.View>
          </View>
        );
    }
  };

  return <View style={styles.container}>{renderLoadingType()}</View>;
};

// --- Helper Components ---

interface FullPageLoaderProps {
  type?: 'dots' | 'pulse' | 'skeleton' | 'spinner' | 'wave';
  message?: string;
}

export const FullPageLoader: React.FC<FullPageLoaderProps> = ({
  type = 'spinner',
  message = 'Loading...',
}) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.fullPageContainer, { backgroundColor: colors.background }]}>
      <LoadingAnimation type={type} size="large" />
      {message && (
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          {message}
        </Text>
      )}
    </View>
  );
};

interface CardLoaderProps {
  type?: 'dots' | 'pulse' | 'skeleton' | 'spinner' | 'wave';
  height?: number;
  style?: ViewStyle;
}

export const CardLoader: React.FC<CardLoaderProps> = ({
  type = 'skeleton',
  height = 100,
  style,
}) => {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.cardLoader,
        { backgroundColor: colors.card, height },
        style,
      ]}
    >
      <LoadingAnimation type={type} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    borderRadius: 50,
  },
  circle: {
    borderRadius: 50,
  },
  spinnerTrack: {
    ...StyleSheet.absoluteFillObject,
    borderStyle: 'solid',
  },
  spinnerArc: {
    ...StyleSheet.absoluteFillObject,
    borderStyle: 'solid',
  },
  bar: {
    borderRadius: 4,
  },
  skeletonContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fullPageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    zIndex: 999,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 8,
    letterSpacing: 0.5,
  },
  cardLoader: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
    // Modern subtle shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
}); 