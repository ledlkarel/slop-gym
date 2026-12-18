import { Image, View } from 'react-native';
import { illustration } from './illustrations';

export function Thumbnail({ name }: { name: string }) {
  const source = illustration(name);
  return source ? (
    <Image source={source.thumb} accessibilityLabel={`${name} illustration`}
      style={{ width: 56, height: 56, borderRadius: 10 }} />
  ) : null;
}

export default function ExerciseImage({ name }: { name: string }) {
  const source = illustration(name);
  if (!source) return null;
  return (
    <View style={{ width: '100%', aspectRatio: source.aspectRatio }}>
      <Image accessibilityLabel={`${name} illustration`} source={source.detail}
        style={{ width: '100%', height: '100%', borderRadius: 15 }} resizeMode="contain" />
    </View>
  );
}
