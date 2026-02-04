import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function HomeScreen({ navigation }) {
    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Decorative ambient glow */}
                <View style={styles.glowOrbTop} />

                <View style={styles.heroSection}>
                    <View style={styles.logoCircle}>
                        <Ionicons name="finger-print-outline" size={64} color="#06b6d4" />
                    </View>
                    <Text style={styles.title}>CYPHER<Text style={styles.titleAccent}>SNAP</Text></Text>
                    <Text style={styles.subtitle}>Secure. Encrypted. Invisible.</Text>
                </View>

                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={styles.primaryButton}
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('Auth')}
                    >
                        <View style={styles.buttonGlow} />
                        <Text style={styles.primaryButtonText}>INITIALIZE SYSTEM</Text>
                        <Ionicons name="chevron-forward" size={20} color="#000" style={styles.iconShift} />
                    </TouchableOpacity>
                </View>

                {/* New Info Section */}
                <View style={styles.infoSection}>
                    <View style={styles.infoItem}>
                        <Ionicons name="shield-checkmark-outline" size={24} color="#06b6d4" />
                        <View style={styles.infoTextContainer}>
                            <Text style={styles.infoTitle}>AES-256 Encryption</Text>
                            <Text style={styles.infoDesc}>Military-grade data protection standard.</Text>
                        </View>
                    </View>

                    <View style={styles.infoItem}>
                        <Ionicons name="image-outline" size={24} color="#06b6d4" />
                        <View style={styles.infoTextContainer}>
                            <Text style={styles.infoTitle}>Steganography</Text>
                            <Text style={styles.infoDesc}>Hide data invisibly within pixels.</Text>
                        </View>
                    </View>

                    <View style={styles.infoItem}>
                        <Ionicons name="lock-closed-outline" size={24} color="#06b6d4" />
                        <View style={styles.infoTextContainer}>
                            <Text style={styles.infoTitle}>Zero Trace</Text>
                            <Text style={styles.infoDesc}>No logs stored on intermediate servers.</Text>
                        </View>
                    </View>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0B0F1A',
    },
    scrollContent: {
        flexGrow: 1,
        padding: 24,
        paddingTop: 80,
        alignItems: 'center',
    },
    glowOrbTop: {
        position: 'absolute',
        top: -100,
        alignSelf: 'center',
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: '#06b6d4',
        opacity: 0.15,
        transform: [{ scaleX: 2 }],
    },
    heroSection: {
        alignItems: 'center',
        width: '100%',
        marginBottom: 40,
    },
    logoCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#161B2E',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        borderWidth: 1,
        borderColor: '#06b6d4',
        shadowColor: '#06b6d4',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 20,
        elevation: 10,
    },
    title: {
        fontSize: 36, // Reduced from 42 to prevent wrapping
        fontWeight: '900',
        color: '#ffffff',
        letterSpacing: 1, // Reduced from 2 to prevent wrapping
        marginBottom: 8,
    },
    titleAccent: {
        color: '#06b6d4',
    },
    subtitle: {
        fontSize: 18,
        color: '#94a3b8',
        fontWeight: '600',
        letterSpacing: 1,
        textAlign: 'center',
    },
    buttonContainer: {
        width: '100%',
        maxWidth: 400,
        marginBottom: 60,
    },
    primaryButton: {
        backgroundColor: '#06b6d4',
        height: 60,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#06b6d4',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        elevation: 8,
    },
    primaryButtonText: {
        color: '#000000',
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: 1,
    },
    iconShift: {
        marginLeft: 8,
        opacity: 0.7,
    },
    infoSection: {
        width: '100%',
        maxWidth: 500,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(22, 27, 46, 0.5)',
        padding: 16,
        borderRadius: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(51, 65, 85, 0.5)',
    },
    infoTextContainer: {
        marginLeft: 16,
        flex: 1,
    },
    infoTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    infoDesc: {
        color: '#94a3b8',
        fontSize: 14,
    },
});
