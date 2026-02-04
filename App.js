import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { View } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';

const DarkTheme = {
    ...DefaultTheme,
    colors: {
        ...DefaultTheme.colors,
        background: '#0B0F1A',
        text: '#ffffff',
        card: '#0B0F1A',
        border: '#334155',
    },
};

export default function App() {
    return (
        <View style={{ flex: 1, backgroundColor: '#0B0F1A' }}>
            <SafeAreaProvider style={{ flex: 1, backgroundColor: '#0B0F1A' }}>
                <NavigationContainer theme={DarkTheme}>
                    <StatusBar style="light" backgroundColor="#0B0F1A" />
                    <AppNavigator />
                </NavigationContainer>
            </SafeAreaProvider>
        </View>
    );
}
