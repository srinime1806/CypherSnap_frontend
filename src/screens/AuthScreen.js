import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    TextInput,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { login, signup } from '../services/api';

export default function AuthScreen({ navigation }) {
    const [isLogin, setIsLogin] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const validateEmail = (email) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    };

    const handleAuth = async () => {
        // 1. Validation
        if (!email || !password) {
            Alert.alert('Protocol Error', 'Credentials required for access.');
            return;
        }

        if (!validateEmail(email)) {
            Alert.alert('Protocol Error', 'Invalid identity format (Email).');
            return;
        }

        if (password.length < 6) {
            Alert.alert('Security Alert', 'Passphrase must be at least 6 characters.');
            return;
        }

        if (!isLogin && password !== confirmPassword) {
            Alert.alert('Security Alert', 'Passphrases do not match.');
            return;
        }

        // 2. API Call
        setLoading(true);
        try {
            if (isLogin) {
                await login({ email, password });
                // Note: In a real app, you'd store the token here using AsyncStorage
                // const token = response.token; 
            } else {
                await signup({ email, password });
                Alert.alert('Registration Success', 'Identity established. Logging in...');
                // Optionally auto-login after signup, or just proceed
            }
            navigation.replace('Main');
        } catch (error) {
            Alert.alert('Access Denied', error.message || 'Authentication failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#94a3b8" />
                    </TouchableOpacity>

                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>AUTHENTICATION</Text>
                        <Text style={styles.headerSubtitle}>Identify yourself to proceed</Text>
                    </View>

                    <View style={styles.card}>
                        {/* Toggle Tabs */}
                        <View style={styles.tabContainer}>
                            <TouchableOpacity
                                style={[styles.tab, isLogin && styles.activeTab]}
                                onPress={() => setIsLogin(true)}
                                disabled={loading}
                            >
                                <Text style={[styles.tabText, isLogin && styles.activeTabText]}>LOGIN</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tab, !isLogin && styles.activeTab]}
                                onPress={() => setIsLogin(false)}
                                disabled={loading}
                            >
                                <Text style={[styles.tabText, !isLogin && styles.activeTabText]}>SIGN UP</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Inputs */}
                        <View style={styles.formContainer}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>IDENTITY // EMAIL</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="user@cypher.net"
                                    placeholderTextColor="#64748b"
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    textContentType="none"
                                    autoComplete="off"
                                    autoCorrect={false}
                                    spellCheck={false}
                                    editable={!loading}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>PASSPHRASE</Text>
                                <View style={styles.passwordContainer}>
                                    <TextInput
                                        style={styles.passwordInput}
                                        placeholder="••••••••••••"
                                        placeholderTextColor="#64748b"
                                        value={password}
                                        onChangeText={setPassword}
                                        secureTextEntry={!showPassword}
                                        textContentType="oneTimeCode"
                                        autoComplete="off"
                                        autoCorrect={false}
                                        spellCheck={false}
                                        editable={!loading}
                                    />
                                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                        <Ionicons
                                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                            size={20}
                                            color="#94a3b8"
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {!isLogin && (
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>CONFIRM PASSPHRASE</Text>
                                    <View style={styles.passwordContainer}>
                                        <TextInput
                                            style={styles.passwordInput}
                                            placeholder="••••••••••••"
                                            placeholderTextColor="#64748b"
                                            value={confirmPassword}
                                            onChangeText={setConfirmPassword}
                                            secureTextEntry={true}
                                            textContentType="oneTimeCode"
                                            autoComplete="off"
                                            autoCorrect={false}
                                            spellCheck={false}
                                            editable={!loading}
                                        />
                                    </View>
                                </View>
                            )}

                            <TouchableOpacity
                                style={[styles.actionButton, loading && styles.actionButtonDisabled]}
                                onPress={handleAuth}
                                activeOpacity={0.8}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#0B0F1A" />
                                ) : (
                                    <Text style={styles.actionButtonText}>
                                        {isLogin ? 'ESTABLISH LINK' : 'REGISTER ID'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    // ... [Styles remain largely similar, but added disabled state]
    container: {
        flex: 1,
        backgroundColor: '#0B0F1A',
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        padding: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButton: {
        position: 'absolute',
        top: Platform.OS === 'android' ? 50 : 20,
        left: 24,
        zIndex: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#161B2E',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#334155',
    },
    header: {
        marginBottom: 40,
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#06b6d4',
        letterSpacing: 2,
        marginBottom: 8,
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#64748b',
        letterSpacing: 0.5,
    },
    card: {
        width: '100%',
        maxWidth: 500,
        backgroundColor: '#161B2E',
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
        borderColor: '#334155',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 8,
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#0B0F1A',
        borderRadius: 12,
        padding: 4,
        marginBottom: 24,
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 10,
    },
    activeTab: {
        backgroundColor: '#1e293b',
        borderWidth: 1,
        borderColor: '#06b6d4',
    },
    tabText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#64748b',
        letterSpacing: 1,
    },
    activeTabText: {
        color: '#06b6d4',
    },
    formContainer: {
        gap: 20,
    },
    inputGroup: {
        gap: 8,
    },
    label: {
        fontSize: 11,
        color: '#06b6d4',
        fontWeight: '700',
        letterSpacing: 1,
        marginLeft: 4,
    },
    input: {
        backgroundColor: '#0B0F1A',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        fontSize: 16,
        color: '#ffffff',
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0B0F1A',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 12,
        paddingHorizontal: 16,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    },
    passwordInput: {
        flex: 1,
        paddingVertical: 16,
        fontSize: 16,
        color: '#ffffff',
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    },
    actionButton: {
        backgroundColor: '#06b6d4',
        marginTop: 12,
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: '#06b6d4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    actionButtonDisabled: {
        backgroundColor: '#475569',
        opacity: 0.7,
    },
    actionButtonText: {
        color: '#0B0F1A',
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 1,
    },
});
