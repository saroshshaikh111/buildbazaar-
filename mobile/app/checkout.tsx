import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { authedPost } from '../lib/api';
import { ChevronLeft, Briefcase, CreditCard, Truck, ArrowRight, ShieldCheck, Calendar, Clock, Banknote } from 'lucide-react-native';

// Next 14 days as tap buttons. Built from local date parts so the day never shifts by timezone.
function deliveryDays() {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const day = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
    const name = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WEEKDAYS[d.getDay()];
    return { value, name, day };
  });
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const SLOTS = ['Morning (8AM - 12PM)', 'Afternoon (12PM - 4PM)', 'Evening (4PM - 9PM)'];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, totalPrice, clearCart, totalItems } = useCart();
  const { user } = useAuth();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [projectName, setProjectName] = useState('');
  const [gstin, setGstin] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliverySlot, setDeliverySlot] = useState(SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'UPI on Delivery'>('Cash on Delivery');

  // Auto-fill user email
  useEffect(() => {
    if (user) {
      setEmail(user.email || '');
      setCustomerName(user.user_metadata?.full_name || user.user_metadata?.name || '');
    }
  }, [user]);

  const handlePlaceOrder = async () => {
    if (!projectName || !customerName || !email || !phone || !shippingAddress || !pincode || !deliveryDate) {
      Alert.alert('Something is missing', 'Please fill all the boxes marked * and choose a delivery date.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      setStep(1);
      Alert.alert('Check the phone number', 'Please enter a 10-digit mobile number. The dealer will call you on it.');
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setStep(1);
      Alert.alert('Check the pincode', 'Please enter a 6-digit pincode.');
      return;
    }

    setLoading(true);

    try {
      const orderPayload = {
        cart,
        formData: {
          customerName,
          email,
          phone,
          shippingAddress,
          pincode,
          projectName,
          gstin,
          businessName,
          deliveryDate,
          deliverySlot,
          paymentMethod
        },
      };

      // Live backend API: verifies the session token, validates prices, makes one order per dealer, sends emails
      const data = await authedPost('/api/checkout', orderPayload);

      // Success
      clearCart();
      // One order per dealer, so a mixed cart returns several order ids
      const ids: string[] = data.orderIds?.length ? data.orderIds : [data.orderId];
      const refs = ids.map((id) => '#' + id.substring(0, 8).toUpperCase()).join(', ');
      const many = ids.length > 1;
      const placed = many
        ? `Your cart had items from ${ids.length} dealers, so we made ${ids.length} orders: ${refs}`
        : `Order number: ${refs}`;
      const who = many ? 'Each dealer' : 'The dealer';
      const alertMsg = paymentMethod === 'UPI on Delivery'
        ? `${placed}\n\n${who} will call you. Pay ${many ? 'each' : 'the'} dealer by UPI when the material reaches your site.`
        : `${placed}\n\n${who} will call you. Pay ${many ? 'each' : 'the'} dealer in cash when the material reaches your site.`;

      Alert.alert(
        'Order Placed',
        alertMsg,
        [
          { 
            text: 'See My Orders', 
            onPress: () => router.replace('/(tabs)/account') 
          }
        ]
      );
    } catch (err: any) {
      console.log('Order error:', err);
      Alert.alert('Order not placed', err.message || 'Please check your internet and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      {/* Header */}
      <View style={styles.navHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn}>
          <ChevronLeft color="#64748b" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
      </View>

      {/* Step Indicators */}
      <View style={styles.stepsContainer}>
        {[
          { id: 1, label: 'Site', icon: Briefcase },
          { id: 2, label: 'Bill', icon: CreditCard },
          { id: 3, label: 'Delivery', icon: Truck }
        ].map((s) => (
          <TouchableOpacity 
            key={s.id} 
            style={[styles.stepTab, step === s.id && styles.activeStepTab]}
            onPress={() => setStep(s.id)}
          >
            <Text style={[styles.stepTabText, step === s.id && styles.activeStepTabText]}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Step 1: Project Info */}
      {step === 1 && (
        <View style={styles.formCard}>
          <Text style={styles.sectionHeader}>Where should we deliver?</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Project / Site Name *</Text>
            <TextInput
              style={styles.input}
              value={projectName}
              onChangeText={setProjectName}
              placeholder="e.g. My house, Vidyanagar"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Contact Person *</Text>
            <TextInput
              style={styles.input}
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Full name"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email *</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@gmail.com"
              placeholderTextColor="#94a3b8"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit mobile number"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Site Address *</Text>
            <TextInput
              style={[styles.input, { height: 80, paddingVertical: 10 }]}
              value={shippingAddress}
              onChangeText={setShippingAddress}
              placeholder="House or plot number, area, landmark"
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Delivery Pincode *</Text>
            <TextInput
              style={styles.input}
              value={pincode}
              onChangeText={setPincode}
              placeholder="6-digit pincode"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
            />
          </View>

          <TouchableOpacity style={styles.nextBtn} onPress={() => setStep(2)}>
            <Text style={styles.nextBtnText}>SAVE & CONTINUE</Text>
            <ArrowRight color="#ffffff" size={16} />
          </TouchableOpacity>
        </View>
      )}

      {/* Step 2: Tax & Billing */}
      {step === 2 && (
        <View style={styles.formCard}>
          <Text style={styles.sectionHeader}>Bill Details</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>GST Number (optional)</Text>
            <TextInput
              style={[styles.input, { fontFamily: 'monospace', letterSpacing: 1 }]}
              value={gstin}
              onChangeText={setGstin}
              placeholder="22AAAAA0000A1Z5"
              placeholderTextColor="#94a3b8"
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Business Name (optional)</Text>
            <TextInput
              style={styles.input}
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="e.g. Skyline Construction Ltd."
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
              <Text style={styles.backBtnText}>BACK</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.nextBtnHalf} onPress={() => setStep(3)}>
              <Text style={styles.nextBtnText}>NEXT STEP</Text>
              <ArrowRight color="#ffffff" size={16} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Step 3: Logistics */}
      {step === 3 && (
        <View style={styles.formCard}>
          <Text style={styles.sectionHeader}>Delivery and Payment</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Delivery Date *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {deliveryDays().map((d) => {
                const active = deliveryDate === d.value;
                return (
                  <TouchableOpacity
                    key={d.value}
                    style={[styles.dateBtn, active && styles.paymentMethodBtnActive]}
                    onPress={() => setDeliveryDate(d.value)}
                  >
                    <Text style={[styles.paymentMethodText, active && styles.paymentMethodTextActive]}>{d.name}</Text>
                    <Text style={[styles.dateBtnDay, active && styles.paymentMethodTextActive]}>{d.day}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Delivery Time *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {SLOTS.map((slot) => (
                <TouchableOpacity key={slot} style={[styles.dateBtn, deliverySlot === slot && styles.paymentMethodBtnActive]} onPress={() => setDeliverySlot(slot)}>
                  <Text style={[styles.paymentMethodText, deliverySlot === slot && styles.paymentMethodTextActive]}>{slot.split(' (')[0]}</Text>
                  <Text style={[styles.dateBtnDay, deliverySlot === slot && styles.paymentMethodTextActive]}>{slot.split('(')[1].replace(')', '')}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Payment Method Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Payment Method *</Text>
            <View style={styles.paymentMethodRow}>
              <TouchableOpacity
                style={[
                  styles.paymentMethodBtn,
                  paymentMethod === 'Cash on Delivery' && styles.paymentMethodBtnActive
                ]}
                onPress={() => setPaymentMethod('Cash on Delivery')}
              >
                <Truck 
                  color={paymentMethod === 'Cash on Delivery' ? '#ffffff' : '#0f172a'} 
                  size={18} 
                  style={{ marginRight: 6 }} 
                />
                <Text style={[
                  styles.paymentMethodText,
                  paymentMethod === 'Cash on Delivery' && styles.paymentMethodTextActive
                ]}>
                  Cash on Delivery
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.paymentMethodBtn,
                  paymentMethod === 'UPI on Delivery' && styles.paymentMethodBtnActive
                ]}
                onPress={() => setPaymentMethod('UPI on Delivery')}
              >
                <Banknote 
                  color={paymentMethod === 'UPI on Delivery' ? '#ffffff' : '#0f172a'} 
                  size={18} 
                  style={{ marginRight: 6 }} 
                />
                <Text style={[
                  styles.paymentMethodText,
                  paymentMethod === 'UPI on Delivery' && styles.paymentMethodTextActive
                ]}>
                  UPI on Delivery
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={{ color: '#64748b', marginBottom: 16, lineHeight: 20 }}>
            You pay the dealer directly when the material reaches your site. Count and check it before you pay.
          </Text>

          <View style={styles.summaryHighlight}>
            <View style={styles.highlightHeader}>
              <ShieldCheck color="#ea580c" size={18} />
              <Text style={styles.highlightTitle}>Order Summary</Text>
            </View>
            <Text style={styles.highlightText}>
              Total Items: {totalItems}
            </Text>
            <Text style={styles.highlightTextBold}>
              Total Cost: ₹{totalPrice.toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setStep(2)}>
              <Text style={styles.backBtnText}>BACK</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.checkoutBtn, loading && styles.disabledBtn]} 
              onPress={handlePlaceOrder}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Text style={styles.checkoutBtnText}>PLACE ORDER</Text>
                  <ArrowRight color="#ffffff" size={16} />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Padding spacing */}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  navBackBtn: {
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  stepsContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    justifyContent: 'space-between',
  },
  stepTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeStepTab: {
    borderBottomColor: '#ea580c',
  },
  stepTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  activeStepTabText: {
    color: '#ea580c',
  },
  formCard: {
    margin: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#0f172a',
    fontWeight: '600',
  },
  nextBtn: {
    backgroundColor: '#ea580c',
    borderRadius: 10,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  nextBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  backBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: '#64748b',
    fontWeight: '800',
    fontSize: 14,
  },
  nextBtnHalf: {
    flex: 2,
    backgroundColor: '#ea580c',
    borderRadius: 10,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  checkoutBtn: {
    flex: 2,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  checkoutBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  disabledBtn: {
    backgroundColor: '#94a3b8',
  },
  summaryHighlight: {
    backgroundColor: '#fff7ed',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ffedd5',
    marginBottom: 20,
  },
  highlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  highlightTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#7c2d12',
  },
  highlightText: {
    fontSize: 13,
    color: '#7c2d12',
    fontWeight: '600',
    marginBottom: 4,
  },
  highlightTextBold: {
    fontSize: 15,
    color: '#ea580c',
    fontWeight: '900',
  },
  paymentMethodRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  paymentMethodBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  paymentMethodBtnActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  paymentMethodText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  paymentMethodTextActive: {
    color: '#ffffff',
  },
  dateBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    marginRight: 8,
  },
  dateBtnDay: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
});
