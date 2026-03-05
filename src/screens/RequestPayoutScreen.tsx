import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { apiService } from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import Svg, { Path } from 'react-native-svg';

// SVG Icon Components
const CurrencyUsdIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M7 15h2c0 1.08 1.37 2 3 2s3-.92 3-2c0-1.1-1.04-1.5-3.24-2.03C9.64 12.44 7 11.78 7 9c0-1.79 1.47-3.31 3.5-3.82V3h3v2.18C15.53 5.69 17 7.21 17 9h-2c0-1.08-1.37-2-3-2s-3 .92-3 2c0 1.1 1.04 1.5 3.24 2.03C14.36 11.56 17 12.22 17 15c0 1.79-1.47 3.31-3.5 3.82V21h-3v-2.18C8.47 18.31 7 16.79 7 15z"
      fill={color}
    />
  </Svg>
);

const EmailIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"
      fill={color}
    />
  </Svg>
);

const BankIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M11.5 1L2 6v2h19V6l-9.5-5zM16 10v4h2v-4h-2zm-5 0v4h2v-4h-2zm-5 0v4h2v-4H6zm17 6H1v2h22v-2zM2 22h3v-2H2v2zm7 0h3v-2H9v2zm7 0h3v-2h-3v2z"
      fill={color}
    />
  </Svg>
);

const CurrencyInrIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M13.66 7H16v2h-2.34c-.43 1.48-1.69 2.64-3.24 2.95L15 17.2V19h-2l-5.58-7.27C6.59 11.58 6 10.84 6 10c0-.8.39-1.53 1.02-1.97C7.45 7.67 8.19 7.36 9 7.31V7h4.66M8 5v2H6v2h2v1c0 .57.48 1 1 1h6v-2h-4.34c.42-1.48 1.69-2.64 3.24-2.95L9.32 2H11v2H8v1zm0 10h8v2H8v-2z"
      fill={color}
    />
  </Svg>
);

const PaypalIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M8.32 21.97a.546.546 0 0 1-.26-.32c-.03-.15-.01-.3.06-.44l1.17-4.02c.04-.13.14-.23.27-.27h3.03c2.76 0 4.55-1.34 4.97-3.74.02-.12.03-.24.04-.36.22.09.42.2.61.32 1.19.79 1.78 1.91 1.95 3.22.41 3.1-1.87 5.23-5.07 5.23h-7.72c-.26 0-.51.02-.74-.04-.05-.06-.09-.13-.1-.2-.04-.13-.01-.26.06-.39l1.17-4.02c.04-.14.14-.24.27-.28h3.03c.94 0 1.72-.17 2.32-.52.4-.23.74-.54 1-1.01H8.32zm10.09-9.06c-.18-1.31-.77-2.43-1.95-3.22-1.04-.69-2.53-1.04-4.44-1.04H5.29c-.34 0-.63.24-.69.57L2 21.7c-.04.3.17.58.48.58h3.54c.34 0 .63-.24.69-.57l.82-3.84h3.03c2.85 0 4.69-1.39 5.12-3.87.03-.19.06-.38.07-.57.48.13.91.31 1.28.53 1.19.79 1.78 1.91 1.95 3.22.41 3.1-1.87 5.23-5.07 5.23h-3.54z"
      fill={color}
    />
  </Svg>
);

const InformationIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"
      fill={color}
    />
  </Svg>
);

const CashCheckIcon = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M3 6h18v2H3V6m0 4h18v2H3v-2m0 4h18v2H3v-2m14 5l-1.41-1.41L18 15.17l3.59 3.58L23 18.17l-5 5z"
      fill={color}
    />
  </Svg>
);

export const RequestPayoutScreen = ({ navigation }: any) => {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('paypal');
  const [paymentDetails, setPaymentDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const { isDarkMode } = useTheme();

  const paymentMethods = [
    { value: 'paypal', label: 'PayPal', IconComponent: PaypalIcon },
    { value: 'bank_transfer', label: 'Bank Transfer', IconComponent: BankIcon },
    { value: 'upi', label: 'UPI', IconComponent: CurrencyInrIcon },
  ];

  const handleSubmit = async () => {
    if (!amount || !paymentDetails) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    try {
      setLoading(true);
      const response = await apiService.requestPayout({
        amount: numAmount,
        paymentMethod,
        paymentDetails: { account: paymentDetails },
      });

      const isUnderThreshold = response.data?.status === 'UNDER_THRESHOLD';

      Alert.alert(
        'Success',
        isUnderThreshold
          ? 'Payout ID stored. We will process your payout once you reach the $50 minimum threshold.'
          : 'Payout request submitted successfully. We will process it within 7-14 business days.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.error ||
          error.message ||
          'Failed to request payout',
      );
    } finally {
      setLoading(false);
    }
  };

  const getPlaceholderText = () => {
    switch (paymentMethod) {
      case 'paypal':
        return 'your PayPal email or ID';
      case 'bank_transfer':
        return 'Account Number';
      case 'upi':
        return 'UPI ID (e.g. name@bank)';
      default:
        return 'Account Details';
    }
  };

  const getDetailsLabel = () => {
    switch (paymentMethod) {
      case 'paypal':
        return 'PayPal ID / Email';
      case 'bank_transfer':
        return 'Account Details';
      case 'upi':
        return 'UPI ID';
      default:
        return 'Payment Details';
    }
  };

  const getDetailsIcon = () => {
    switch (paymentMethod) {
      case 'paypal':
        return EmailIcon;
      case 'upi':
        return CurrencyInrIcon;
      default:
        return BankIcon;
    }
  };

  const DetailsIcon = getDetailsIcon();

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#2C2F5A' : '#F8FAFF' },
      ]}
    >
      {/* Amount Input */}
      <View style={styles.section}>
        <Text
          style={[styles.label, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}
        >
          Amount (USD)
        </Text>
        <View
          style={[
            styles.inputWrapper,
            { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' },
          ]}
        >
          <CurrencyUsdIcon
            color={isDarkMode ? '#B0B8D0' : '#5C668C'}
            size={24}
          />
          <TextInput
            style={[
              styles.input,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="50.00"
            placeholderTextColor={isDarkMode ? '#5C668C' : '#B0B8D0'}
          />
        </View>
        <Text
          style={[styles.hint, { color: isDarkMode ? '#B0B8D0' : '#5C668C' }]}
        >
          Minimum payout: $50
        </Text>
      </View>

      {/* Payment Method Selection */}
      <View style={styles.section}>
        <Text
          style={[styles.label, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}
        >
          Payment Method
        </Text>
        <View style={styles.methodsContainer}>
          {paymentMethods.map(method => (
            <TouchableOpacity
              key={method.value}
              style={[
                styles.methodCard,
                {
                  backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF',
                  borderColor:
                    paymentMethod === method.value
                      ? '#6C5CE7'
                      : isDarkMode
                      ? '#4A4E7A'
                      : '#EDF0F7',
                  borderWidth: paymentMethod === method.value ? 2 : 1,
                },
              ]}
              onPress={() => setPaymentMethod(method.value)}
            >
              <method.IconComponent
                size={32}
                color={
                  paymentMethod === method.value
                    ? '#6C5CE7'
                    : isDarkMode
                    ? '#B0B8D0'
                    : '#5C668C'
                }
              />
              <Text
                style={[
                  styles.methodLabel,
                  {
                    color:
                      paymentMethod === method.value
                        ? '#6C5CE7'
                        : isDarkMode
                        ? '#FFFFFF'
                        : '#1A1F71',
                  },
                ]}
              >
                {method.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Payment Details Input */}
      <View style={styles.section}>
        <Text
          style={[styles.label, { color: isDarkMode ? '#FFFFFF' : '#1A1F71' }]}
        >
          {getDetailsLabel()}
        </Text>
        <View
          style={[
            styles.inputWrapper,
            { backgroundColor: isDarkMode ? '#24274A' : '#FFFFFF' },
          ]}
        >
          <DetailsIcon color={isDarkMode ? '#B0B8D0' : '#5C668C'} size={24} />
          <TextInput
            style={[
              styles.input,
              { color: isDarkMode ? '#FFFFFF' : '#1A1F71' },
            ]}
            value={paymentDetails}
            onChangeText={setPaymentDetails}
            placeholder={getPlaceholderText()}
            placeholderTextColor={isDarkMode ? '#5C668C' : '#B0B8D0'}
            keyboardType={
              paymentMethod === 'paypal' ? 'email-address' : 'default'
            }
            autoCapitalize="none"
          />
        </View>
      </View>

      {/* Info Box */}
      <View
        style={[
          styles.infoBox,
          { backgroundColor: isDarkMode ? '#24274A' : '#EDF0F7' },
        ]}
      >
        <InformationIcon color={isDarkMode ? '#4CE8E8' : '#6C5CE7'} size={24} />
        <Text
          style={[
            styles.infoText,
            { color: isDarkMode ? '#B0B8D0' : '#5C668C' },
          ]}
        >
          Payout requests are processed within 7-14 business days. You will
          receive a notification once your payout is completed.
        </Text>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        style={[
          styles.submitButton,
          { backgroundColor: '#6C5CE7', opacity: loading ? 0.7 : 1 },
        ]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <CashCheckIcon color="#fff" size={24} />
            <Text style={styles.submitButtonText}>Request Payout</Text>
          </>
        )}
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    fontFamily: 'System',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  input: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
    fontFamily: 'System',
  },
  hint: {
    fontSize: 13,
    marginTop: 8,
    fontStyle: 'italic',
    fontFamily: 'System',
  },
  methodsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  methodCard: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
    marginHorizontal: 4,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  methodLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 10,
    textAlign: 'center',
    fontFamily: 'System',
  },
  infoBox: {
    flexDirection: 'row',
    margin: 20,
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    marginLeft: 12,
    fontFamily: 'System',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 20,
    padding: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
    fontFamily: 'System',
  },
});
