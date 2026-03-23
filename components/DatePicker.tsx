import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Platform,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { Calendar, X, Check } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface DatePickerProps {
  value: string;
  onChangeDate: (date: string) => void;
  placeholder?: string;
  label?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChangeDate,
  placeholder = 'Select date',
  label,
}) => {
  const { colors } = useTheme();
  const [showPicker, setShowPicker] = useState(false);

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const handleDateSelect = (dateString: string) => {
    // Validate date format YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      onChangeDate(dateString);
      setShowPicker(false);
    } else {
      onChangeDate(dateString);
    }
  };

  // For web, use a simple date input
  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        {label && (
          <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        )}
        <View
          style={[
            styles.inputContainer,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Calendar size={20} color={colors.textSecondary} />
          <input
            type="date"
            value={value}
            onChange={(e) => onChangeDate(e.target.value)}
            placeholder={placeholder}
            style={{
              flex: 1,
              marginLeft: 12,
              padding: 8,
              border: 'none',
              outline: 'none',
              backgroundColor: 'transparent',
              color: colors.text,
              fontSize: 16,
              fontFamily: 'inherit',
            }}
          />
        </View>
      </View>
    );
  }

  // For mobile, use a picker modal
  const [tempDate, setTempDate] = useState({ year: '', month: '', day: '' });
  
  const parseDate = (dateString: string) => {
    if (!dateString) return { year: '', month: '', day: '' };
    const [year, month, day] = dateString.split('-');
    return { year: year || '', month: month || '', day: day || '' };
  };

  const handleOpenPicker = () => {
    const parsed = parseDate(value);
    setTempDate(parsed);
    setShowPicker(true);
  };

  const handleConfirmDate = () => {
    const { year, month, day } = tempDate;
    if (year && month && day) {
      const dateStr = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      onChangeDate(dateStr);
    }
    setShowPicker(false);
  };

  const generateYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear - 5; i <= currentYear + 20; i++) {
      years.push(i.toString());
    }
    return years;
  };

  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString());
  const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString());
  const years = generateYears();

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      )}
      <TouchableOpacity
        style={[
          styles.inputContainer,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        onPress={handleOpenPicker}
      >
        <Calendar size={20} color={colors.textSecondary} />
        <Text style={[styles.input, { color: value ? colors.text : colors.textSecondary }]}>
          {value ? formatDate(value) : placeholder}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={showPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowPicker(false)}>
          <Pressable style={[styles.pickerModal, { backgroundColor: colors.background }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Date</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <X size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.pickerContainer}>
              <View style={styles.pickerColumn}>
                <Text style={[styles.columnLabel, { color: colors.textSecondary }]}>Month</Text>
                <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                  {months.map((m) => (
                    <TouchableOpacity
                      key={`month-${m}`}
                      style={[
                        styles.pickerItem,
                        tempDate.month === m && { backgroundColor: colors.primary + '20' },
                      ]}
                      onPress={() => setTempDate({ ...tempDate, month: m })}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          { color: tempDate.month === m ? colors.primary : colors.text },
                        ]}
                      >
                        {m}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.pickerColumn}>
                <Text style={[styles.columnLabel, { color: colors.textSecondary }]}>Day</Text>
                <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                  {days.map((d) => (
                    <TouchableOpacity
                      key={`day-${d}`}
                      style={[
                        styles.pickerItem,
                        tempDate.day === d && { backgroundColor: colors.primary + '20' },
                      ]}
                      onPress={() => setTempDate({ ...tempDate, day: d })}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          { color: tempDate.day === d ? colors.primary : colors.text },
                        ]}
                      >
                        {d}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.pickerColumn}>
                <Text style={[styles.columnLabel, { color: colors.textSecondary }]}>Year</Text>
                <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                  {years.map((y) => (
                    <TouchableOpacity
                      key={`year-${y}`}
                      style={[
                        styles.pickerItem,
                        tempDate.year === y && { backgroundColor: colors.primary + '20' },
                      ]}
                      onPress={() => setTempDate({ ...tempDate, year: y })}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          { color: tempDate.year === y ? colors.primary : colors.text },
                        ]}
                      >
                        {y}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.confirmButton, { backgroundColor: colors.primary }]}
              onPress={handleConfirmDate}
            >
              <View style={{ marginRight: 8 }}>
                <Check size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.confirmButtonText}>Confirm</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModal: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  pickerContainer: {
    flexDirection: 'row',
    height: 250,
    marginBottom: 20,
  },
  pickerColumn: {
    flex: 1,
    marginHorizontal: 4,
  },
  columnLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  picker: {
    flex: 1,
  },
  pickerItem: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginVertical: 2,
    alignItems: 'center',
  },
  pickerItemText: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 3,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
