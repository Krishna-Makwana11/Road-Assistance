import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#1E3A8A',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#FFF',
          borderTopWidth: 1,
          borderTopColor: '#E2E8F0',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerStyle: { backgroundColor: '#1E3A8A' },
        headerTintColor: '#FFF',
        headerTitleStyle: { fontWeight: 'bold' }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeTabIndicator : null}>
              <Ionicons name="home" size={24} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="active"
        options={{
          title: 'Active Tickets',
          tabBarLabel: 'Active',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeTabIndicator : null}>
              <Ionicons name="time" size={24} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Ticket History',
          tabBarLabel: 'History',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeTabIndicator : null}>
              <Ionicons name="list" size={24} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'User Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeTabIndicator : null}>
              <Ionicons name="person" size={24} color={color} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = {
  activeTabIndicator: {
    borderTopWidth: 3,
    borderTopColor: '#1E3A8A',
    width: 45,
    alignItems: 'center',
    paddingTop: 4,
    marginTop: -8
  }
};
