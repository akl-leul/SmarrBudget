import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

type CurrencyType = 'USD' | 'ETB';

interface CurrencyConfig {
  code: CurrencyType;
  symbol: string;
  name: string;
  rate: number; // Exchange rate to USD
  flag: string;
}

const CURRENCIES: Record<CurrencyType, CurrencyConfig> = {
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    rate: 1,
    flag: '🇺🇸',
  },
  ETB: {
    code: 'ETB',
    symbol: 'ETB ',
    name: 'Ethiopian Birr',
    rate: 154.14, // 1 USD = 123.5 ETB (approximate, can be updated)
    flag: '🇪🇹',
  },
};

type CurrencyContextType = {
  currency: CurrencyType;
  currencyConfig: CurrencyConfig;
  setCurrency: (currency: CurrencyType) => Promise<void>;
  formatCurrency: (amount: number) => string;
  convertAmount: (amount: number, from: CurrencyType, to: CurrencyType) => number;
};

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyType>('USD');
  const { user } = useAuth();

  useEffect(() => {
    loadCurrency();
  }, [user]);

  const loadCurrency = async () => {
    try {
      const key = user ? `currency_${user.id}` : 'currency_default';
      const stored = await AsyncStorage.getItem(key);
      if (stored && (stored === 'USD' || stored === 'ETB')) {
        setCurrencyState(stored as CurrencyType);
      }
    } catch (error) {
      console.error('Error loading currency:', error);
    }
  };

  const setCurrency = async (newCurrency: CurrencyType) => {
    try {
      const key = user ? `currency_${user.id}` : 'currency_default';
      await AsyncStorage.setItem(key, newCurrency);
      setCurrencyState(newCurrency);
    } catch (error) {
      console.error('Error saving currency:', error);
    }
  };

  const formatCurrency = (amount: number): string => {
    const config = CURRENCIES[currency];
    const isNegative = amount < 0;
    const absAmount = Math.abs(amount);
    
    const formatted = absAmount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const result = `${config.symbol}${formatted}`;
    return isNegative ? `-${result}` : result;
  };

  const convertAmount = (amount: number, from: CurrencyType, to: CurrencyType): number => {
    if (from === to) return amount;
    
    // Convert to USD first, then to target currency
    const amountInUSD = amount / CURRENCIES[from].rate;
    return amountInUSD * CURRENCIES[to].rate;
  };

  const currencyConfig = CURRENCIES[currency];

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        currencyConfig,
        setCurrency,
        formatCurrency,
        convertAmount,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return context;
}

// Export currencies for use in settings
export { CURRENCIES };
export type { CurrencyType };

