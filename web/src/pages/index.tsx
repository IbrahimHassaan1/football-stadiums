import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { motion } from 'framer-motion';
import StadiumCard from '@/components/StadiumCard';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import type { Stadium } from '../../../shared/src/types/stadium';

// Placeholder data until real API is connected
const placeholderStadiums: Stadium[] = [
  {
    id: 1,
    name: 'Estadio Azteca',
    city: 'Mexico City',
    country: 'Mexico',
    capacity: 87523,
    builtYear: 1987,
    surface: 'Grass',
    lat: 19.3438,
    lng: -99.1873,
    imageUrl: 'https://example.com/placeholder.jpg',
    description: 'Iconic stadium in Mexico City...'
  },
  {
    id: 2,
    name: 'Camp Nou',
    city: 'Barcelona',
    country: 'Spain',
    capacity: 99354,
    builtYear: 1957,
    surface: 'Grass',
    lat: 41.3809,
    lng: 2.1228,
    imageUrl: 'https://example.com/placeholder.jpg',
    description: 'FC Barcelona home ground...'
  }
];

export default function Home() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow p-4 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">{t('appTitle')}</h1>
        <LanguageSwitcher />
      </header>

      <main className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {placeholderStadiums.map((stadium) => (
          <motion.div key={stadium.id} whileHover={{ scale: 1.02 }}>
            <Link href={`/stadium/${stadium.id}`}>
              <StadiumCard stadium={stadium} />
            </Link>
          </motion.div>
        ))}
      </main>
    </div>
  );
}