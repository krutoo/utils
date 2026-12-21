import type { FC } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStableCallback } from '@krutoo/utils/react';
import { StatusBar } from 'expo-status-bar';

export const App: FC = () => {
  const handleClick = useStableCallback(() => {
    Alert.alert('Successful tap', 'Package @krutoo/utils working!');
  });

  return (
    <View style={styles.container}>
      <Text>Tap to debug</Text>

      <Pressable onPress={handleClick} style={styles.button}>
        <Text style={{ color: '#fff' }}>Debug</Text>
      </Pressable>

      <StatusBar style='auto' />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    gap: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    padding: 16,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
});
