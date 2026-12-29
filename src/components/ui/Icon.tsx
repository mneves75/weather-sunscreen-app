import Moon from 'lucide-react-native/icons/moon';
import Sun from 'lucide-react-native/icons/sun';

export function Icon({ name, size, color }: { name: 'sun' | 'moon'; size: number; color: string }) {
  const Glyph = name === 'sun' ? Sun : Moon;
  return <Glyph size={size} color={color} />;
}
