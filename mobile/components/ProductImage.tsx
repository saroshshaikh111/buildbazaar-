import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Package } from 'lucide-react-native';

// Product photo, or a plain box icon when there is no photo or it fails to load.
export default function ProductImage({ path, style }: { path?: string | null; style: any }) {
  const [failed, setFailed] = useState(false);
  if (!path || failed) {
    return (
      <View style={[style, { alignItems: 'center', justifyContent: 'center' }]}>
        <Package color="#cbd5e1" size={36} />
      </View>
    );
  }
  const uri = path.startsWith('http') ? path : `https://www.gobuildbazaar.com${path}`;
  return <Image source={{ uri }} style={style} resizeMode="contain" onError={() => setFailed(true)} />;
}
