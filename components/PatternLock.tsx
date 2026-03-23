// components/PatternLock.tsx
import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, PanResponder, Text, Dimensions } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface Point {
  x: number;
  y: number;
  id: number;
}

interface PatternLockProps {
  onPatternComplete: (pattern: string) => void;
  pattern?: string;
  showPattern?: boolean;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const dotSize = 20;
const dotSpacing = 80;
const patternSize = 3;

export default function PatternLock({ 
  onPatternComplete, 
  pattern: existingPattern,
  showPattern = false 
}: PatternLockProps) {
  const { colors } = useTheme();
  const [pattern, setPattern] = useState<number[]>([]);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  // Calculate the pattern container size
  const patternContainerWidth = dotSpacing * 2 + dotSize;
  const patternContainerHeight = dotSpacing * 2 + dotSize;

  // Generate dots with proper positioning
  const [dots] = useState<Point[][]>(() => {
    const dotsArray: Point[][] = [];
    
    // Center the dots in the container
    const startX = dotSize;
    const startY = dotSize;
    
    for (let row = 0; row < patternSize; row++) {
      const rowDots: Point[] = [];
      for (let col = 0; col < patternSize; col++) {
        rowDots.push({
          x: col * dotSpacing + startX,
          y: row * dotSpacing + startY,
          id: row * patternSize + col
        });
      }
      dotsArray.push(rowDots);
    }
    return dotsArray;
  });

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    
    onPanResponderGrant: (evt) => {
      const { locationX, locationY } = evt.nativeEvent;
      const dot = findNearestDot(locationX, locationY);
      
      if (dot && !pattern.includes(dot.id)) {
        setIsDrawing(true);
        setPattern([dot.id]);
        setCurrentPath([dot]);
      }
    },
    
    onPanResponderMove: (evt) => {
      if (!isDrawing) return;
      
      const { locationX, locationY } = evt.nativeEvent;
      const dot = findNearestDot(locationX, locationY);
      
      if (dot && !pattern.includes(dot.id)) {
        setPattern(prev => [...prev, dot.id]);
        setCurrentPath(prev => [...prev, dot]);
      } else if (currentPath.length > 0) {
        // Update current path to show line to current position
        const lastDot = currentPath[currentPath.length - 1];
        setCurrentPath([...currentPath, { x: locationX, y: locationY, id: -1 }]);
      }
    },
    
    onPanResponderRelease: () => {
      if (isDrawing && pattern.length >= 4) {
        onPatternComplete(pattern.join('-'));
        resetPattern();
      } else if (pattern.length < 4) {
        // Pattern too short
        resetPattern();
      }
      setIsDrawing(false);
    }
  });

  const findNearestDot = (x: number, y: number): Point | null => {
    const threshold = dotSize * 1.5; // Increase threshold for better touch detection
    
    for (const row of dots) {
      for (const dot of row) {
        const distance = Math.sqrt(Math.pow(x - dot.x, 2) + Math.pow(y - dot.y, 2));
        if (distance < threshold) {
          return dot;
        }
      }
    }
    return null;
  };

  const resetPattern = () => {
    setPattern([]);
    setCurrentPath([]);
    setIsDrawing(false);
  };

  const getDotStyle = (dotId: number) => {
    const isActive = pattern.includes(dotId);
    const baseStyle = {
      width: dotSize,
      height: dotSize,
      borderRadius: dotSize / 2,
      position: 'absolute' as const,
      backgroundColor: isActive ? colors.primary : colors.border,
      borderWidth: 2,
      borderColor: isActive ? colors.primary : colors.border,
      zIndex: isActive ? 2 : 1,
    };
    
    return baseStyle;
  };

  const renderPatternLines = () => {
    if (currentPath.length < 2) return null;
    
    const lines = [];
    for (let i = 0; i < currentPath.length - 1; i++) {
      const start = currentPath[i];
      const end = currentPath[i + 1];
      
      // Calculate line properties
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      
      // Center the line on the dot
      const lineStartX = start.x;
      const lineStartY = start.y;
      
      lines.push(
        <View
          key={`line-${i}`}
          style={[
            styles.line,
            {
              left: lineStartX,
              top: lineStartY,
              width: length,
              transform: [{ rotate: `${angle}deg` }],
              backgroundColor: colors.primary,
              zIndex: 0,
            }
          ]}
        />
      );
    }
    
    return lines;
  };

  const renderExistingPattern = () => {
    if (!showPattern || !existingPattern) return null;
    
    const patternIds = existingPattern.split('-').map(id => parseInt(id));
    const patternDots = patternIds.map(id => {
      const row = Math.floor(id / patternSize);
      const col = id % patternSize;
      return dots[row][col];
    });
    
    const lines = [];
    for (let i = 0; i < patternDots.length - 1; i++) {
      const start = patternDots[i];
      const end = patternDots[i + 1];
      
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      
      lines.push(
        <View
          key={`existing-line-${i}`}
          style={[
            styles.line,
            {
              left: start.x,
              top: start.y,
              width: length,
              transform: [{ rotate: `${angle}deg` }],
              backgroundColor: colors.primary + '40',
              zIndex: 0,
            }
          ]}
        />
      );
    }
    
    return lines;
  };

  return (
    <View style={styles.container}>
      <View style={styles.patternContainer}>
        <View 
          style={[
            styles.patternGrid,
            {
              width: patternContainerWidth,
              height: patternContainerHeight,
            }
          ]}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setContainerSize({ width, height });
          }}
        >
          {renderExistingPattern()}
          {renderPatternLines()}
          
          {dots.map((row, rowIndex) =>
            row.map((dot, colIndex) => (
              <View
                key={`${rowIndex}-${colIndex}`}
                style={[
                  getDotStyle(dot.id),
                  {
                    left: dot.x - dotSize / 2,
                    top: dot.y - dotSize / 2,
                  }
                ]}
              />
            ))
          )}
          
          <View
            {...panResponder.panHandlers}
            style={styles.touchArea}
          />
        </View>
      </View>
      
      <Text style={[styles.instruction, { color: colors.text }]}>
        {isDrawing ? 'Release finger when done' : 'Draw a pattern (connect at least 4 dots)'}
      </Text>
      
      {pattern.length > 0 && (
        <Text style={[styles.patternText, { color: colors.text }]}>
          Pattern: {pattern.length} dots connected
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  patternContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  patternGrid: {
    position: 'relative',
  },
  touchArea: {
    position: 'absolute',
    top: -dotSize,
    left: -dotSize,
    right: -dotSize,
    bottom: -dotSize,
    zIndex: 3,
  },
  line: {
    height: 3,
    position: 'absolute',
    transformOrigin: '0 50%',
  },
  instruction: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
  patternText: {
    textAlign: 'center',
    marginTop: 10,
    fontSize: 12,
  },
});