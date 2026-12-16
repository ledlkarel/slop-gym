import { Image, View } from 'react-native';
import { illustration } from './illustrations';

export default function ExerciseImage({ name }: { name: string }) {
  const source = illustration(name);
  if (!source) return null;
  return (
    <View style={{ width: '100%', aspectRatio: source.aspectRatio }}>
      <Image accessibilityLabel={`${name}: start and end positions`} source={source.detail}
        style={{ width: '100%', height: '100%', borderRadius: 15 }} resizeMode="contain" />
    </View>
  );
}
