import { Moon, Sun } from 'lucide-react-native';

export function Icon({ name, size, color }: { name: 'sun' | 'moon'; size: number; color: string }) {
  const Glyph = name === 'sun' ? Sun : Moon;
  return <Glyph size={size} color={color} />;
}
