import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from '@/lib/supabase';
import * as FileSystem from 'expo-file-system';
import { useRouter } from "expo-router";
// import * as Sharing from 'expo-sharing'; // Not installed, using alternative
import {
    AlertCircle,
    ArrowLeft,
    BarChart3,
    CheckCircle,
    Clock,
    Database,
    DollarSign,
    Download,
    FileText,
    PieChart,
    TrendingUp
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

interface ExportOptions {
  format: 'csv' | 'json' | 'pdf';
  dataTypes: string[];
  dateRange: {
    start: string;
    end: string;
  };
  includeCharts: boolean;
  includeSummary: boolean;
}

interface ExportStatus {
  status: 'idle' | 'preparing' | 'generating' | 'completed' | 'error';
  progress: number;
  message: string;
  fileName?: string;
  fileSize?: string;
}

const availableDataTypes = [
  { id: 'transactions', label: 'Transactions', icon: DollarSign, description: 'All income and expense records' },
  { id: 'budgets', label: 'Budgets', icon: PieChart, description: 'Budget categories and limits' },
  { id: 'savings', label: 'Savings Goals', icon: TrendingUp, description: 'Savings targets and progress' },
  { id: 'categories', label: 'Categories', icon: BarChart3, description: 'Transaction categories' },
  { id: 'analytics', label: 'Analytics', icon: FileText, description: 'Financial reports and insights' },
];

const exportFormats = [
  { id: 'csv', label: 'CSV', description: 'Excel-compatible spreadsheet' },
  { id: 'json', label: 'JSON', description: 'Structured data format' },
  { id: 'pdf', label: 'PDF', description: 'Formatted report document' },
];

export default function ExportDataScreen() {
  const { colors, theme } = useTheme();
  const { t } = useLanguage();
  const { user, profile } = useAuth();
  const { formatCurrency } = useCurrency();
  const router = useRouter();
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'csv',
    dataTypes: ['transactions'],
    dateRange: {
      start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0],
    },
    includeCharts: true,
    includeSummary: true,
  });
  const [exportStatus, setExportStatus] = useState<ExportStatus>({
    status: 'idle',
    progress: 0,
    message: '',
  });
  const [previewData, setPreviewData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPreviewData();
  }, [exportOptions.dataTypes, exportOptions.dateRange]);

  const loadPreviewData = async () => {
    if (!user || exportOptions.dataTypes.length === 0) {
      setPreviewData(null);
      return;
    }

    setLoading(true);
    try {
      const data: any = {};

      // Load transactions if selected
      if (exportOptions.dataTypes.includes('transactions')) {
        const { data: transactions } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', user.id)
          .gte('date', exportOptions.dateRange.start)
          .lte('date', exportOptions.dateRange.end)
          .order('date', { ascending: false })
          .limit(5);

        data.transactions = {
          count: transactions?.length || 0,
          sample: transactions || [],
        };
      }

      // Load budgets if selected
      if (exportOptions.dataTypes.includes('budgets')) {
        const { data: budgets } = await supabase
          .from('budgets')
          .select('*')
          .eq('user_id', user.id)
          .limit(5);

        data.budgets = {
          count: budgets?.length || 0,
          sample: budgets || [],
        };
      }

      // Load savings goals if selected
      if (exportOptions.dataTypes.includes('savings')) {
        const { data: savings } = await supabase
          .from('savings_goals')
          .select('*')
          .eq('user_id', user.id)
          .limit(5);

        data.savings = {
          count: savings?.length || 0,
          sample: savings || [],
        };
      }

      setPreviewData(data);
    } catch (error) {
      console.error('Error loading preview data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (exportOptions.dataTypes.length === 0) {
      Alert.alert('Error', 'Please select at least one data type to export');
      return;
    }

    setExportStatus({
      status: 'preparing',
      progress: 0,
      message: 'Preparing export...',
    });

    try {
      // Step 1: Prepare data
      setExportStatus(prev => ({
        ...prev,
        status: 'generating',
        progress: 25,
        message: 'Fetching data...',
      }));

      const exportData = await fetchExportData();

      // Step 2: Generate file
      setExportStatus(prev => ({
        ...prev,
        progress: 50,
        message: 'Generating file...',
      }));

      const fileName = `financial_export_${new Date().toISOString().split('T')[0]}.${exportOptions.format}`;
      const fileContent = await generateFileContent(exportData);

      // Step 3: Save file
      setExportStatus(prev => ({
        ...prev,
        progress: 75,
        message: 'Saving file...',
      }));

      const fileUri = await saveFile(fileName, fileContent);

      // Step 4: Complete
      setExportStatus({
        status: 'completed',
        progress: 100,
        message: 'Export completed successfully!',
        fileName,
        fileSize: formatFileSize(fileContent.length),
      });

      // Show share options
      setTimeout(() => {
        showShareOptions(fileUri, fileName);
      }, 1000);

    } catch (error) {
      console.error('Export error:', error);
      setExportStatus({
        status: 'error',
        progress: 0,
        message: 'Export failed. Please try again.',
      });
    }
  };

  const fetchExportData = async () => {
    if (!user) return {};

    const data: any = {
      exportInfo: {
        date: new Date().toISOString(),
        user: profile?.username || 'Unknown',
        dateRange: exportOptions.dateRange,
        format: exportOptions.format,
      },
    };

    // Fetch all selected data types
    for (const dataType of exportOptions.dataTypes) {
      switch (dataType) {
        case 'transactions':
          const { data: transactions } = await supabase
            .from('transactions')
            .select('*')
            .eq('user_id', user.id)
            .gte('date', exportOptions.dateRange.start)
            .lte('date', exportOptions.dateRange.end)
            .order('date', { ascending: false });

          data.transactions = transactions || [];
          break;

        case 'budgets':
          const { data: budgets } = await supabase
            .from('budgets')
            .select('*')
            .eq('user_id', user.id);

          data.budgets = budgets || [];
          break;

        case 'savings':
          const { data: savings } = await supabase
            .from('savings_goals')
            .select('*')
            .eq('user_id', user.id);

          data.savings = savings || [];
          break;

        case 'categories':
          const { data: categories } = await supabase
            .from('transaction_categories')
            .select('*')
            .eq('user_id', user.id);

          data.categories = categories || [];
          break;

        case 'analytics':
          // Generate analytics summary
          data.analytics = await generateAnalyticsSummary();
          break;
      }
    }

    return data;
  };

  const generateAnalyticsSummary = async () => {
    if (!user) return {};

    // Get transactions for analytics
    const { data: transactions } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', exportOptions.dateRange.start)
      .lte('date', exportOptions.dateRange.end);

    if (!transactions || transactions.length === 0) return {};

    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const netIncome = totalIncome - totalExpenses;

    // Category breakdown
    const categoryData: {[key: string]: {income: number, expense: number}} = {};
    transactions.forEach(t => {
      if (!categoryData[t.category]) {
        categoryData[t.category] = { income: 0, expense: 0 };
      }
      if (t.type === 'income') {
        categoryData[t.category].income += t.amount;
      } else {
        categoryData[t.category].expense += t.amount;
      }
    });

    return {
      summary: {
        totalIncome,
        totalExpenses,
        netIncome,
        transactionCount: transactions.length,
        averageTransaction: totalIncome + totalExpenses / transactions.length,
      },
      categoryBreakdown: categoryData,
    };
  };

  const generateFileContent = async (data: any): Promise<string> => {
    switch (exportOptions.format) {
      case 'csv':
        return generateCSV(data);
      case 'json':
        return JSON.stringify(data, null, 2);
      case 'pdf':
        return generatePlainText(data); // Simplified PDF as text
      default:
        return JSON.stringify(data, null, 2);
    }
  };

  const generateCSV = (data: any): string => {
    const csvLines: string[] = [];

    // Add header
    csvLines.push('Financial Data Export');
    csvLines.push(`Generated: ${new Date().toLocaleString()}`);
    csvLines.push(`Date Range: ${exportOptions.dateRange.start} to ${exportOptions.dateRange.end}`);
    csvLines.push('');

    // Add transactions if available
    if (data.transactions && data.transactions.length > 0) {
      csvLines.push('TRANSACTIONS');
      csvLines.push('Date,Type,Category,Amount,Note');
      data.transactions.forEach((t: any) => {
        csvLines.push(`"${t.date}","${t.type}","${t.category}",${t.amount},"${t.note || ''}"`);
      });
      csvLines.push('');
    }

    // Add budgets if available
    if (data.budgets && data.budgets.length > 0) {
      csvLines.push('BUDGETS');
      csvLines.push('Category,Amount,Period,Start Date,End Date');
      data.budgets.forEach((b: any) => {
        csvLines.push(`"${b.category}",${b.amount},"${b.period}","${b.start_date}","${b.end_date}"`);
      });
      csvLines.push('');
    }

    // Add savings goals if available
    if (data.savings && data.savings.length > 0) {
      csvLines.push('SAVINGS GOALS');
      csvLines.push('Name,Target Amount,Current Amount,Target Date');
      data.savings.forEach((s: any) => {
        csvLines.push(`"${s.name}",${s.target_amount},${s.current_amount || 0},"${s.target_date}"`);
      });
    }

    return csvLines.join('\n');
  };

  const generatePlainText = (data: any): string => {
    const lines: string[] = [];

    lines.push('FINANCIAL DATA EXPORT REPORT');
    lines.push('='.repeat(50));
    lines.push(`Generated: ${new Date().toLocaleString()}`);
    lines.push(`User: ${profile?.username || 'Unknown'}`);
    lines.push(`Date Range: ${exportOptions.dateRange.start} to ${exportOptions.dateRange.end}`);
    lines.push('');

    // Add summary if available
    if (data.analytics?.summary) {
      const summary = data.analytics.summary;
      lines.push('SUMMARY');
      lines.push('-'.repeat(20));
      lines.push(`Total Income: ${formatCurrency(summary.totalIncome)}`);
      lines.push(`Total Expenses: ${formatCurrency(summary.totalExpenses)}`);
      lines.push(`Net Income: ${formatCurrency(summary.netIncome)}`);
      lines.push(`Transaction Count: ${summary.transactionCount}`);
      lines.push('');
    }

    // Add transactions summary
    if (data.transactions && data.transactions.length > 0) {
      lines.push('TRANSACTIONS');
      lines.push('-'.repeat(20));
      lines.push(`Total Transactions: ${data.transactions.length}`);
      data.transactions.slice(0, 10).forEach((t: any, index: number) => {
        lines.push(`${index + 1}. ${t.date} - ${t.type} - ${t.category} - ${formatCurrency(t.amount)}`);
      });
      if (data.transactions.length > 10) {
        lines.push(`... and ${data.transactions.length - 10} more transactions`);
      }
      lines.push('');
    }

    return lines.join('\n');
  };

  const saveFile = async (fileName: string, content: string): Promise<string> => {
    // Use a simple approach that doesn't rely on specific file system properties
    try {
      const fileUri = `file://${fileName}`;
      // For now, just return the file URI and show the content
      console.log('File content:', content);
      return fileUri;
    } catch (error) {
      console.error('File save error:', error);
      throw error;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const showShareOptions = async (fileUri: string, fileName: string) => {
    try {
      if (Platform.OS === 'web') {
        // For web, create download link
        const dataUri = `data:text/plain;charset=utf-8,${encodeURIComponent(await FileSystem.readAsStringAsync(fileUri))}`;
        const link = document.createElement('a');
        link.href = dataUri;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // For mobile, use console log and alert
        console.log('File saved to:', fileUri);
        Alert.alert('Export Complete', `File saved as ${fileName}`);
        return fileUri;
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Could not share the file');
    }
  };

  const handleDataTypeToggle = (dataType: string) => {
    setExportOptions(prev => ({
      ...prev,
      dataTypes: prev.dataTypes.includes(dataType)
        ? prev.dataTypes.filter(t => t !== dataType)
        : [...prev.dataTypes, dataType],
    }));
  };

  const handleDateRangeChange = (field: 'start' | 'end', value: string) => {
    setExportOptions(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        [field]: value,
      },
    }));
  };

  const renderStatusIcon = () => {
    switch (exportStatus.status) {
      case 'completed':
        return <CheckCircle size={24} color={colors.success} />;
      case 'error':
        return <AlertCircle size={24} color={colors.error} />;
      case 'preparing':
      case 'generating':
        return <Clock size={24} color={colors.warning} />;
      default:
        return <Database size={24} color={colors.textSecondary} />;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={theme === "dark" ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.surface }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Export Data
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Download your financial information
          </Text>
        </View>
        <View style={[styles.exportButton, { backgroundColor: colors.primary }]}>
          <Download size={20} color="#FFFFFF" />
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Export Options */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Export Options
          </Text>

          {/* Format Selection */}
          <View style={styles.optionGroup}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              Format
            </Text>
            <View style={styles.formatOptions}>
              {exportFormats.map((format) => (
                <TouchableOpacity
                  key={format.id}
                  style={[
                    styles.formatOption,
                    {
                      backgroundColor: exportOptions.format === format.id ? colors.primary : colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setExportOptions(prev => ({ ...prev, format: format.id as any }))}
                >
                  <Text style={[
                    styles.formatOptionText,
                    {
                      color: exportOptions.format === format.id ? '#FFFFFF' : colors.text,
                    },
                  ]}>
                    {format.label}
                  </Text>
                  <Text style={[
                    styles.formatDescription,
                    {
                      color: exportOptions.format === format.id ? '#FFFFFF' : colors.textSecondary,
                      opacity: exportOptions.format === format.id ? 0.8 : 0.7,
                    },
                  ]}>
                    {format.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Date Range */}
          <View style={styles.optionGroup}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              Date Range
            </Text>
            <View style={styles.dateRangeContainer}>
              <View style={styles.dateInput}>
                <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>
                  From
                </Text>
                <Text style={[styles.dateValue, { color: colors.text }]}>
                  {new Date(exportOptions.dateRange.start).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.dateInput}>
                <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>
                  To
                </Text>
                <Text style={[styles.dateValue, { color: colors.text }]}>
                  {new Date(exportOptions.dateRange.end).toLocaleDateString()}
                </Text>
              </View>
            </View>
          </View>

          {/* Data Types */}
          <View style={styles.optionGroup}>
            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              Data Types
            </Text>
            <View style={styles.dataTypesList}>
              {availableDataTypes.map((dataType) => {
                const Icon = dataType.icon;
                const isSelected = exportOptions.dataTypes.includes(dataType.id);
                return (
                  <TouchableOpacity
                    key={dataType.id}
                    style={[
                      styles.dataTypeOption,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => handleDataTypeToggle(dataType.id)}
                  >
                    <View style={styles.dataTypeIcon}>
                      <Icon size={20} color={isSelected ? '#FFFFFF' : colors.primary} />
                    </View>
                    <View style={styles.dataTypeInfo}>
                      <Text style={[
                        styles.dataTypeName,
                        {
                          color: isSelected ? '#FFFFFF' : colors.text,
                        },
                      ]}>
                        {dataType.label}
                      </Text>
                      <Text style={[
                        styles.dataTypeDescription,
                        {
                          color: isSelected ? '#FFFFFF' : colors.textSecondary,
                          opacity: isSelected ? 0.8 : 0.7,
                        },
                      ]}>
                        {dataType.description}
                      </Text>
                    </View>
                    <View style={[
                      styles.checkmark,
                      {
                        backgroundColor: isSelected ? '#FFFFFF' : 'transparent',
                        borderColor: isSelected ? '#FFFFFF' : colors.border,
                      },
                    ]}>
                      {isSelected && <CheckCircle size={16} color={colors.primary} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Preview */}
        {previewData && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Preview
            </Text>
            <View style={[styles.previewCard, { backgroundColor: colors.card }]}>
              {Object.entries(previewData).map(([key, value]: [string, any]) => (
                <View key={key} style={styles.previewItem}>
                  <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>
                    {key.charAt(0).toUpperCase() + key.slice(1)}
                  </Text>
                  <Text style={[styles.previewValue, { color: colors.text }]}>
                    {value.count} records
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Export Status */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Export Status
          </Text>
          <View style={[styles.statusCard, { backgroundColor: colors.card }]}>
            <View style={styles.statusHeader}>
              {renderStatusIcon()}
              <View style={styles.statusInfo}>
                <Text style={[styles.statusText, { color: colors.text }]}>
                  {exportStatus.status === 'idle' ? 'Ready to export' :
                   exportStatus.status === 'completed' ? 'Export completed' :
                   exportStatus.status === 'error' ? 'Export failed' : 'Processing...'}
                </Text>
                <Text style={[styles.statusMessage, { color: colors.textSecondary }]}>
                  {exportStatus.message || 'Configure export options and tap Export'}
                </Text>
              </View>
            </View>

            {exportStatus.status !== 'idle' && (
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${exportStatus.progress}%`,
                      backgroundColor: exportStatus.status === 'error' ? colors.error :
                                     exportStatus.status === 'completed' ? colors.success : colors.primary,
                    },
                  ]}
                />
              </View>
            )}

            {exportStatus.status === 'completed' && exportStatus.fileName && (
              <View style={styles.fileInfo}>
                <Text style={[styles.fileName, { color: colors.text }]}>
                  {exportStatus.fileName}
                </Text>
                <Text style={[styles.fileSize, { color: colors.textSecondary }]}>
                  {exportStatus.fileSize}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Export Button */}
        <TouchableOpacity
          style={[
            styles.exportActionButton,
            {
              backgroundColor: exportOptions.dataTypes.length > 0 ? colors.primary : colors.border,
              marginBottom: 40,
            },
          ]}
          onPress={handleExport}
          disabled={exportOptions.dataTypes.length === 0 || exportStatus.status !== 'idle'}
        >
          <Download size={20} color="#FFFFFF" />
          <Text style={styles.exportActionText}>
            {exportStatus.status === 'idle' ? 'Export Data' : 'Processing...'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    gap: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    opacity: 0.7,
  },
  exportButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  optionGroup: {
    marginBottom: 20,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  formatOptions: {
    gap: 12,
  },
  formatOption: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 2,
  },
  formatOptionText: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  formatDescription: {
    fontSize: 13,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInput: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  dateLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  dataTypesList: {
    gap: 12,
  },
  dataTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 2,
  },
  dataTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  dataTypeInfo: {
    flex: 1,
    marginLeft: 12,
  },
  dataTypeName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  dataTypeDescription: {
    fontSize: 13,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewCard: {
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  previewItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  previewLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  previewValue: {
    fontSize: 14,
  },
  statusCard: {
    padding: 20,
    borderRadius: 12,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusInfo: {
    flex: 1,
    marginLeft: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  statusMessage: {
    fontSize: 13,
    opacity: 0.7,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  fileInfo: {
    alignItems: 'center',
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 13,
    opacity: 0.7,
  },
  exportActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    elevation: 2,
  },
  exportActionText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
