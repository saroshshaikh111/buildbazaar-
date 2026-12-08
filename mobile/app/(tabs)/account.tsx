import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, Alert, Linking } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { useCart } from '../../context/CartContext';
import { updateOrderStatus, deleteAccount, PRIVACY_URL, HELP_URL } from '../../lib/api';
import { User, ClipboardList, LogOut, CheckCircle, Clock, Building2, MessageSquare, Star, Trash2, ShieldCheck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AccountScreen() {
  const router = useRouter();
  const { user, logout, setUser } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const insets = useSafeAreaInsets();
  const { clearCart } = useCart();
  const [deleting, setDeleting] = useState(false);

  // Reload each time the tab opens, so a new order or status shows.
  useFocusEffect(useCallback(() => {
    async function fetchOrders() {
      if (!user) return;
      setLoadingOrders(true);
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (data) {
          setOrders(data);
        }
      } catch (err) {
        console.log("Failed to load order history from Supabase:", err);
      } finally {
        setLoadingOrders(false);
      }
    }

    fetchOrders();
  }, [user]));

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    Alert.alert(
      'Confirm Action',
      `Are you sure you want to mark this order as ${newStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          onPress: async () => {
            try {
              // Server verifies ownership, updates status and sends the email
              await updateOrderStatus(orderId, newStatus);
              setOrders((prevOrders: any[]) => prevOrders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
              Alert.alert('Success', `Order marked as ${newStatus}.`);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to update status.');
            }
          }
        }
      ]
    );
  };

  const runDelete = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      clearCart();
      setOrders([]);
      // The account is gone on the server, so only clear the login saved on this phone.
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      setUser(null); // even if the sign-out call could not reach the server
      Alert.alert('Account deleted', 'Your BuildBazaar account is deleted.');
    } catch (err: any) {
      Alert.alert('Account not deleted', err.message || 'Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete your account?',
      'This deletes your login, and your name, phone and address from past orders. If you have a shop, its products are deleted too. Orders not sent yet are cancelled. This cannot be undone.',
      [
        { text: 'Keep my account', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: runDelete },
      ]
    );
  };

  const handleLogout = () => {
    logout();
    setOrders([]);
    alert('Logged out successfully!');
  };

  return (
    <View style={styles.mainContainer}>
      {/* Premium Header */}
      <View style={[styles.customHeader, { paddingTop: insets.top }]}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity onPress={() => router.push('/(tabs)')} style={styles.logoContainer}>
            <Building2 color="#ea580c" size={20} style={{ marginRight: 6 }} />
            <Text style={styles.logoText}>
              Build<Text style={styles.orangeLogoText}>Bazaar</Text><Text style={styles.dotComText}>.com</Text>
            </Text>
          </TouchableOpacity>
          <Text style={styles.headerTitleText}>My Account</Text>
        </View>
      </View>

      <ScrollView style={styles.container}>
        {!user ? (
          <View style={styles.loginGateBox}>
            <User color="#64748b" size={64} style={styles.gateIcon} />
            <Text style={styles.gateTitle}>My Account</Text>
            <Text style={styles.gateDesc}>
              Log in to place orders and see your order status.
            </Text>
            <TouchableOpacity 
              style={styles.loginBtn}
              onPress={() => router.push('/auth')}
            >
              <Text style={styles.loginBtnText}>Log In or Create Account</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.profileBox}>
            {/* User Profile Info */}
            <View style={styles.userCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.email?.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userRole}>MY ACCOUNT</Text>
                <Text style={styles.userEmail}>{user.email}</Text>
              </View>
              <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                <LogOut color="#ef4444" size={20} />
              </TouchableOpacity>
            </View>

            {/* Direct Tester Feedback Card for Play Store Compliance */}
            <View style={styles.feedbackCard}>
              <View style={styles.feedbackCardHeader}>
                <Star color="#ea580c" size={18} fill="#ea580c" />
                <Text style={styles.feedbackCardTitle}>Help Us Improve BuildBazaar</Text>
              </View>
              <Text style={styles.feedbackCardDesc}>
                Tell us what you like and what we should fix.
              </Text>
              <TouchableOpacity 
                style={styles.feedbackBtn} 
                onPress={() => Linking.openURL('https://play.google.com/store/apps/details?id=com.gobuildbazaar.app')}
              >
                <MessageSquare color="#ffffff" size={16} style={{ marginRight: 8 }} />
                <Text style={styles.feedbackBtnText}>Leave Feedback on Google Play</Text>
              </TouchableOpacity>
            </View>

            {/* Sourcing Order History */}
            <View style={styles.historyHeader}>
              <ClipboardList color="#0f172a" size={20} />
              <Text style={styles.historyTitle}>My Orders</Text>
            </View>

            {loadingOrders && orders.length === 0 ? (
              <ActivityIndicator color="#ea580c" size="large" style={{ marginVertical: 20 }} />
            ) : orders.length === 0 ? (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyHistoryText}>No orders yet.</Text>
                <TouchableOpacity 
                  style={styles.startOrderBtn}
                  onPress={() => router.push('/(tabs)/products')}
                >
                  <Text style={styles.startOrderBtnText}>See Materials</Text>
                </TouchableOpacity>
              </View>
            ) : (
            <View style={styles.orderList}>
              {orders.map((order) => (
                <View key={order.id} style={styles.orderCard}>
                  <View style={styles.orderCardHeader}>
                    <View>
                      <Text style={styles.orderIdText}>Order Ref: {order.id.substring(0, 8).toUpperCase()}</Text>
                      <Text style={styles.orderDateText}>
                        {new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </Text>
                    </View>
                    <View style={[
                      styles.statusBadge,
                      order.status === 'Delivered' ? styles.statusBadgeDelivered : 
                      ['Disputed', 'Cancelled'].includes(order.status) ? styles.statusBadgeDisputed : styles.statusBadgeProcessing
                    ]}>
                      {order.status === 'Delivered' ? (
                        <CheckCircle color="#16a34a" size={12} />
                      ) : ['Disputed', 'Cancelled'].includes(order.status) ? (
                        <CheckCircle color="#ef4444" size={12} />
                      ) : (
                        <Clock color="#ea580c" size={12} />
                      )}
                      <Text style={[
                        styles.statusBadgeText,
                        order.status === 'Delivered' ? styles.statusBadgeTextDelivered : 
                        ['Disputed', 'Cancelled'].includes(order.status) ? styles.statusBadgeTextDisputed : styles.statusBadgeTextProcessing
                      ]}>
                        {order.status}
                      </Text>
                    </View>
                  </View>

                  {/* Order Items list preview */}
                  <View style={styles.orderItemsBox}>
                    {order.order_items?.map((item: any) => (
                      <Text key={item.id} style={styles.orderItemRow}>
                        • {item.title} <Text style={styles.dimText}>x {item.quantity}</Text>
                      </Text>
                    ))}
                  </View>

                  {order.status === 'Cancelled' && <Text style={styles.orderItemRow}>This order is cancelled. You do not need to pay.</Text>}
                  {order.status === 'Disputed' && <Text style={styles.orderItemRow}>Problem reported. Our team will call you.</Text>}
                  {order.status === 'Dispatched' && (
                    <View style={styles.escrowActionsRow}>
                      <TouchableOpacity 
                        style={styles.confirmDeliveryBtn}
                        onPress={() => handleUpdateStatus(order.id, 'Delivered')}
                      >
                        <Text style={styles.confirmDeliveryBtnText}>Confirm Delivery</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.reportIssueBtn}
                        onPress={() => handleUpdateStatus(order.id, 'Disputed')}
                      >
                        <Text style={styles.reportIssueBtnText}>Report Issue</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={styles.orderCardFooter}>
                    <Text style={styles.addressText} numberOfLines={1}>
                      Site: {order.shipping_address}
                    </Text>
                    <Text style={styles.totalPriceText}>
                      ₹{parseFloat(order.total_amount).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

        <View style={styles.legalBox}>
          <TouchableOpacity style={styles.legalRow} onPress={() => Linking.openURL(HELP_URL).catch(() => {})}>
            <MessageSquare color="#475569" size={20} />
            <Text style={styles.legalText}>Help and contact</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.legalRow} onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})}>
            <ShieldCheck color="#475569" size={20} />
            <Text style={styles.legalText}>Privacy Policy</Text>
          </TouchableOpacity>
          {user && (
            <TouchableOpacity style={[styles.legalRow, styles.deleteRow]} onPress={handleDeleteAccount} disabled={deleting}>
              {deleting ? <ActivityIndicator color="#dc2626" size="small" /> : <Trash2 color="#dc2626" size={20} />}
              <Text style={[styles.legalText, styles.deleteText]}>{deleting ? 'Deleting…' : 'Delete my account'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  legalBox: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginHorizontal: 16,
    marginBottom: 32,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  legalText: {
    marginLeft: 12,
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  deleteRow: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  deleteText: {
    color: '#dc2626',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loginGateBox: {
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  gateIcon: {
    marginBottom: 16,
    opacity: 0.6,
  },
  gateTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 8,
  },
  gateDesc: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 28,
  },
  loginBtn: {
    backgroundColor: '#ea580c',
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  profileBox: {
    padding: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ea580c',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  userInfo: {
    flex: 1,
  },
  userRole: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ea580c',
    letterSpacing: 1.5,
  },
  userEmail: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  logoutBtn: {
    padding: 8,
  },
  feedbackCard: {
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#ffedd5',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  feedbackCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  feedbackCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#9a3412',
    marginLeft: 6,
  },
  feedbackCardDesc: {
    fontSize: 12,
    color: '#7c2d12',
    lineHeight: 18,
    marginBottom: 12,
  },
  feedbackBtn: {
    backgroundColor: '#ea580c',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  feedbackBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    marginLeft: 8,
  },
  emptyHistory: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 24,
    alignItems: 'center',
  },
  emptyHistoryText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  startOrderBtn: {
    borderWidth: 1.5,
    borderColor: '#ea580c',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  startOrderBtnText: {
    color: '#ea580c',
    fontWeight: '800',
    fontSize: 13,
  },
  orderList: {
    marginBottom: 20,
  },
  orderCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 12,
  },
  orderCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 10,
    marginBottom: 10,
  },
  orderIdText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  orderDateText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  statusBadgeProcessing: {
    backgroundColor: '#fff7ed',
  },
  statusBadgeDelivered: {
    backgroundColor: '#f0fdf4',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusBadgeTextProcessing: {
    color: '#ea580c',
  },
  statusBadgeTextDelivered: {
    color: '#16a34a',
  },
  orderItemsBox: {
    marginBottom: 12,
  },
  orderItemRow: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
    marginBottom: 4,
  },
  dimText: {
    color: '#94a3b8',
    fontWeight: '500',
  },
  orderCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  addressText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    flex: 1,
    marginRight: 10,
  },
  totalPriceText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#ea580c',
  },
  mainContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  customHeader: {
    backgroundColor: '#0f172a', // Slate 900
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  orangeLogoText: {
    color: '#ea580c',
  },
  dotComText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
  },
  headerTitleText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusBadgeDisputed: {
    backgroundColor: '#fef2f2',
  },
  statusBadgeTextDisputed: {
    color: '#ef4444',
  },
  escrowActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  confirmDeliveryBtn: {
    flex: 2,
    backgroundColor: '#16a34a',
    borderRadius: 8,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeliveryBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  reportIssueBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#ef4444',
    borderRadius: 8,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportIssueBtnText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '800',
  },
});
