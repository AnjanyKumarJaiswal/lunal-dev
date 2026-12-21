import { useTheme } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'

export default function Index() {
  const { colors } = useTheme()
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Lunal</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '600' },
})
