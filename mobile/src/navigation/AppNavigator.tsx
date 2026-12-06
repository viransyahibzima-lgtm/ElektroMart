import React from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import { NavigationContainer, type NavigatorScreenParams } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createStackNavigator } from '@react-navigation/stack'
import { Ionicons } from '@expo/vector-icons'

import HomeScreen from '@/screens/HomeScreen'
import ProductsScreen from '@/screens/ProductsScreen'
import ProductDetailScreen from '@/screens/ProductDetailScreen'
import CartScreen from '@/screens/CartScreen'
import CheckoutScreen from '@/screens/CheckoutScreen'
import ProfileScreen from '@/screens/ProfileScreen'
import LoginScreen from '@/screens/LoginScreen'
import RegisterScreen from '@/screens/RegisterScreen'
import OrdersScreen from '@/screens/OrdersScreen'
import AddressesScreen from '@/screens/AddressesScreen'
import NotificationsScreen from '@/screens/NotificationsScreen'
import AdminPanelScreen from '@/screens/admin/AdminPanelScreen'
import AdminOrdersScreen from '@/screens/admin/AdminOrdersScreen'
import AdminProductsScreen from '@/screens/admin/AdminProductsScreen'
import AdminUsersScreen from '@/screens/admin/AdminUsersScreen'
import AdminContentScreen from '@/screens/admin/AdminContentScreen'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined
  ProductDetail: { slug: string }
  Checkout: { buyNow?: { id: string; name: string; price: number; image: string; stock: number; qty: number } } | undefined
  Login: undefined
  Register: undefined
  Orders: undefined
  Addresses: undefined
  Notifications: undefined
  AdminHome: undefined
  AdminOrders: undefined
  AdminProducts: undefined
  AdminUsers: undefined
  AdminContent: undefined
}

export type TabParamList = {
  Home: undefined
  Products: undefined
  Cart: undefined
  Profile: undefined
}

const Tab = createBottomTabNavigator<TabParamList>()
const Stack = createStackNavigator<RootStackParamList>()

function AdminBadge() {
  return (
    <View style={{ marginRight: 12, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: '#ee4d2d', fontSize: 10, fontWeight: '800' }}>ADMIN</Text>
    </View>
  )
}

const stackOptions = {
  headerStyle: { backgroundColor: '#ee4d2d' },
  headerTintColor: '#fff',
  headerTitleStyle: { color: '#fff', fontWeight: '700' as const },
  headerBackTitleVisible: false,
  cardStyle: { backgroundColor: '#f5f5f5' },
}

function TabNavigator() {
  const { totalItems } = useCart()

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#eee',
          borderTopWidth: 1,
          paddingBottom: 6,
          paddingTop: 6,
          height: 60,
        },
        tabBarActiveTintColor: '#ee4d2d',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsScreen}
        options={{
          tabBarLabel: 'Produk',
          tabBarIcon: ({ color, size }) => <Ionicons name="grid" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          tabBarLabel: 'Keranjang',
          tabBarBadge: totalItems > 0 ? totalItems : undefined,
          tabBarBadgeStyle: { backgroundColor: '#ee4d2d', color: '#fff', fontSize: 10 },
          tabBarIcon: ({ color, size }) => <Ionicons name="cart" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profil',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  )
}

export default function AppNavigator() {
  const { loading, profile } = useAuth()
  const isAdmin = profile?.role === 'admin'

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator color="#ee4d2d" />
      </View>
    )
  }

  return (
    <NavigationContainer key={isAdmin ? 'admin' : 'shop'}>
      {isAdmin ? (
        <Stack.Navigator initialRouteName="AdminHome" screenOptions={stackOptions}>
          <Stack.Screen name="AdminHome" component={AdminPanelScreen} options={{ title: 'Panel Admin', headerRight: () => <AdminBadge /> }} />
          <Stack.Screen name="AdminOrders" component={AdminOrdersScreen} options={{ title: 'Kelola Pesanan', headerRight: () => <AdminBadge /> }} />
          <Stack.Screen name="AdminProducts" component={AdminProductsScreen} options={{ title: 'Kelola Produk', headerRight: () => <AdminBadge /> }} />
          <Stack.Screen name="AdminContent" component={AdminContentScreen} options={{ title: 'Konten Beranda', headerRight: () => <AdminBadge /> }} />
          <Stack.Screen name="AdminUsers" component={AdminUsersScreen} options={{ title: 'Kelola Pengguna', headerRight: () => <AdminBadge /> }} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator initialRouteName="Tabs" screenOptions={stackOptions}>
          <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: 'Detail Produk' }} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Checkout' }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Masuk' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Daftar' }} />
          <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: 'Pesanan Saya' }} />
          <Stack.Screen name="Addresses" component={AddressesScreen} options={{ title: 'Alamat Tersimpan' }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifikasi' }} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  )
}
