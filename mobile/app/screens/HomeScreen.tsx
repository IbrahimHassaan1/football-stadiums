// mobile/app/screens/HomeScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/StackNavigator';
import { useNavigation } from '@react-navigation/native';

export type Stadium = {
  id: number;
  name: string;
  city: string;
  country: string;
  capacity?: number;
  imageUrl?: string;
  description?: string;
  lat?: number;
  lng?: number;
};

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const [stadiums, setStadiums] = useState<Stadium[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStadiums = async () => {
      try {
        const resp = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/stadiums`);
        if (!resp.ok) throw new Error(`API error ${resp.status}`);
        const data: Stadium[] = await resp.json();
        setStadiums(data);
      } catch (e: any) {
        console.warn('Failed to load stadiums, using fallback data', e);
        setError(e.message);
        // fallback static data
        setStadiums([
          {
            id: 1,
            name: 'Estadio Azteca',
            city: 'Mexico City',
            country: 'Mexico',
            capacity: 87523,
            imageUrl: 'https://via.placeholder.com/120x80',
          },
          {
            id: 2,
            name: 'Camp Nou',
            city: 'Barcelona',
            country: 'Spain',
            capacity: 99354,
            imageUrl: 'https://via.placeholder.com/120x80',
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchStadiums();
  }, []);

  const renderItem = ({ item }: { item: Stadium }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Detail', { stadiumId: item.id })}
    >
      {item.imageUrl && (
        <Image source={{ uri: item.imageUrl }} style={styles.image} />
      )}
      <View style={styles.info}>
        <Text style={styles.title}>{item.name}</Text>
        <Text style={styles.subtitle}>{item.city}, {item.country}</Text>
        {item.capacity && <Text style={styles.caption}>Capacity: {item.capacity.toLocaleString()}</Text>}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error && <Text style={styles.error}>Error: {error}</Text>}
      <FlatList
        data={stadiums}
        keyExtractor={item => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 10 },
  card: { flexDirection: 'row', marginBottom: 12, backgroundColor: '#f5f5f5', borderRadius: 8, overflow: 'hidden' },
  image: { width: 120, height: 80 },
  info: { flex: 1, padding: 8 },
  title: { fontSize: 16, fontWeight: '600' },
  subtitle: { fontSize: 13, color: '#555' },
  caption: { fontSize: 12, color: '#777' },
  error: { color: 'red', margin: 8 },
});