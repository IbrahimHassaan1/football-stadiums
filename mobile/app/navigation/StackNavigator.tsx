// mobile/app/navigation/StackNavigator.tsx
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../screens/HomeScreen';
import StadiumDetailScreen from '../screens/StadiumDetailScreen';

export type RootStackParamList = {
  Home: undefined;
  Detail: { stadiumId: number };
};

const Stack = createStackNavigator<RootStackParamList>();

export default function StackNavigator() {
  return (
    <Stack.Navigator initialRouteName="Home">
      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Stadiums' }} />
      <Stack.Screen name="Detail" component={StadiumDetailScreen} options={{ title: 'Stadium Details' }} />
    </Stack.Navigator>
  );
}
