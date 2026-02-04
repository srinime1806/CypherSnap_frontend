import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    TextInput,
    StyleSheet,
    ScrollView,
    Image,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Dimensions,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import { createSecret, revealSecret, revealSecretFromFile } from '../services/api';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function MainScreen({ navigation }) {
    const [mode, setMode] = useState('encrypt');

    // Encrypt State
    const [image, setImage] = useState(null);
    const [message, setMessage] = useState('');
    const [password, setPassword] = useState('');
    const [maxViews, setMaxViews] = useState('');
    const [generatedLink, setGeneratedLink] = useState('');
    const [generatedImage, setGeneratedImage] = useState(null);

    // Decrypt State
    const [decryptLink, setDecryptLink] = useState(''); // This acts as the ID input
    const [decryptPassword, setDecryptPassword] = useState('');
    const [decryptedResult, setDecryptedResult] = useState(null);
    const [isFileDecrypt, setIsFileDecrypt] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    // Helper: Convert URI to Base64
    const convertImageToBase64 = async (uri) => {
        try {
            if (Platform.OS === 'web') {
                const response = await fetch(uri);
                const blob = await response.blob();
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            }

            // ✅ native
            const base64 = await FileSystem.readAsStringAsync(uri, {
                encoding: FileSystem.EncodingType.Base64,
            });

            const getMimeType = (url) => {
                const ext = url.split('.').pop().toLowerCase();
                if (ext === 'png') return 'image/png';
                if (ext === 'gif') return 'image/gif';
                return 'image/jpeg';
            };
            const mime = getMimeType(uri);

            return `data:${mime};base64,${base64}`;

        } catch (err) {
            console.error('Image conversion error:', err);
            throw new Error('Failed to process image');
        }
    };

    const pickImage = async () => {
        setErrorMsg('');
        try {
            const mediaTypes = ImagePicker.MediaTypeOptions ? ImagePicker.MediaTypeOptions.Images : 'Images';
            let result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: mediaTypes,
                allowsEditing: false,
                quality: 0.7, // Optimized for upload
            });

            if (!result.canceled) {
                setImage(result.assets[0].uri);
                setGeneratedLink('');
            } else {
                console.log('User cancelled image picker');
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Gallery Error', `Failed to open gallery: ${error.message}`);
        }
    };

    const handleGenerate = async () => {
        setErrorMsg('');
        // 1. Validation
        if (!image || !message || !password) {
            setErrorMsg('Missing Data: Image, message, and password are required.');
            return;
        }

        const views = parseInt(maxViews) || 1;
        if (views < 1) {
            setErrorMsg('Invalid Input: Max views must be at least 1.');
            return;
        }

        setLoading(true);
        try {
            // 2. Process Image
            const base64Image = await convertImageToBase64(image);

            // 3. API Call
            const payload = {
                image: base64Image,
                message,
                password,
                maxViews: views
            };

            const response = await createSecret(payload);

            // 4. Success
            // Assuming backend returns { linkId: "...", image: "..." }
            const linkId = response.linkId || response.id || "UNKNOWN_ID";
            setGeneratedLink(linkId);
            setGeneratedImage(response.image); // This is the encrypted PNG base64

        } catch (error) {
            setErrorMsg(error.message || 'Encryption Failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadImage = async () => {
        if (!generatedImage) return;

        try {
            if (Platform.OS === 'web') {
                const link = document.createElement('a');
                link.href = generatedImage;
                link.download = `CypherSnap_${generatedLink || 'secret'}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                Alert.alert('Success', 'Image saved to your Downloads.');
            } else {
                // Request permissions - only write access since we just want to save
                const { status } = await MediaLibrary.requestPermissionsAsync(true);
                if (status !== 'granted') {
                    Alert.alert('Permission Denied', 'We need gallery permissions to save the image.');
                    return;
                }

                // Save to temporary file first as MediaLibrary needs a file URI
                const filename = `${FileSystem.cacheDirectory}CypherSnap_${generatedLink}.png`;
                await FileSystem.writeAsStringAsync(filename, generatedImage.split(',')[1], {
                    encoding: FileSystem.EncodingType.Base64,
                });

                // Save to Gallery
                const asset = await MediaLibrary.createAssetAsync(filename);
                await MediaLibrary.createAlbumAsync('CypherSnap', asset, false);

                Alert.alert('Saved to Gallery', 'Encrypted image has been saved to your "CypherSnap" album.');
            }
        } catch (error) {
            console.error('Download error:', error);
            Alert.alert('Error', 'Failed to save image.');
        }
    };

    const handleCopy = async () => {
        await Clipboard.setStringAsync(generatedLink);
        Alert.alert('Copied', 'ID copied to clipboard.');
    };

    const pickDecryptFile = async () => {
        setErrorMsg('');
        try {
            const mediaTypes = ImagePicker.MediaTypeOptions ? ImagePicker.MediaTypeOptions.Images : 'Images';
            let result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: mediaTypes,
                allowsEditing: false,
                quality: 1, // Full quality for decryption
            });

            if (!result.canceled) {
                setSelectedFile(result.assets[0].uri);
                setDecryptedResult(null);
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Gallery Error', `Failed to open gallery: ${error.message}`);
        }
    };

    const handleDecrypt = async () => {
        setErrorMsg('');
        setDecryptedResult(null);

        if (isFileDecrypt) {
            if (!selectedFile || !decryptPassword) {
                setErrorMsg('Missing Data: Secure image and password are required.');
                return;
            }
        } else {
            if (!decryptLink || !decryptPassword) {
                setErrorMsg('Missing Credentials: Link ID and password are required.');
                return;
            }
        }

        setLoading(true);
        try {
            let response;
            if (isFileDecrypt) {
                const base64Image = await convertImageToBase64(selectedFile);
                response = await revealSecretFromFile({
                    image: base64Image,
                    password: decryptPassword
                });
            } else {
                // API Call
                // decryptLink here serves as the ID
                response = await revealSecret(decryptLink, { password: decryptPassword });
            }

            setDecryptedResult({
                message: response.message,
                image: response.image // Expecting base64 string or URL
            });
        } catch (error) {
            setErrorMsg(error.message || 'Decryption Failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDecryptAnother = () => {
        setDecryptLink('');
        setDecryptPassword('');
        setDecryptedResult(null);
        setSelectedFile(null);
        setErrorMsg('');
        setShowPassword(false);
    };

    const handleEncryptAnother = () => {
        setImage(null);
        setMessage('');
        setPassword('');
        setMaxViews('');
        setGeneratedLink('');
        setGeneratedImage(null);
        setErrorMsg('');
        setShowPassword(false);
    };

    const handleLogout = () => {
        navigation.replace('Home');
    }

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.flexContainer}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <View style={styles.header}>
                    <View>
                        <Text style={styles.headerTitle}>SECURE TERMINAL</Text>
                        <Text style={styles.headerSubtitle}>Status: Connected // AES-256</Text>
                    </View>
                    <TouchableOpacity style={styles.powerBtn} onPress={handleLogout}>
                        <Ionicons name="power" size={20} color="#ef4444" />
                    </TouchableOpacity>
                </View>

                <View style={styles.cardContainer}>
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Tabs */}
                        <View style={styles.tabRow}>
                            <TouchableOpacity
                                style={[styles.tabBtn, mode === 'encrypt' && styles.tabActive]}
                                onPress={() => setMode('encrypt')}
                                disabled={loading}
                            >
                                <Text style={[styles.tabTxt, mode === 'encrypt' && styles.tabTxtActive]}>ENCRYPT</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tabBtn, mode === 'decrypt' && styles.tabActive]}
                                onPress={() => setMode('decrypt')}
                                disabled={loading}
                            >
                                <Text style={[styles.tabTxt, mode === 'decrypt' && styles.tabTxtActive]}>DECRYPT</Text>
                            </TouchableOpacity>
                        </View>

                        {mode === 'encrypt' ? (
                            // Flexible Layout for Encrypt
                            <View style={styles.formFill}>

                                {/* Image Area */}
                                <View style={styles.flexSection}>
                                    <Text style={styles.label}>TARGET MEDIA</Text>
                                    <TouchableOpacity style={styles.uploadArea} onPress={pickImage} activeOpacity={0.8} disabled={loading}>
                                        {image ? (
                                            <Image source={{ uri: image }} style={styles.previewImage} />
                                        ) : (
                                            <View style={styles.uploadPlaceholder}>
                                                <View style={styles.uploadIconCircle}>
                                                    <Ionicons name="cloud-upload-outline" size={32} color="#06b6d4" />
                                                </View>
                                                <Text style={styles.uploadHint}>TAP TO UPLOAD IMAGE</Text>
                                            </View>
                                        )}
                                        {image && (
                                            <View style={styles.refreshIcon}>
                                                <Ionicons name="sync" size={16} color="#fff" />
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                </View>

                                {/* Message Input */}
                                <View style={styles.section}>
                                    <Text style={styles.label}>HIDDEN PAYLOAD</Text>
                                    <TextInput
                                        style={styles.inputMessage}
                                        placeholder="Enter secret message..."
                                        placeholderTextColor="#475569"
                                        multiline
                                        value={message}
                                        onChangeText={setMessage}
                                        textContentType="none"
                                        autoComplete="off"
                                        autoCorrect={false}
                                        spellCheck={false}
                                        editable={!loading}
                                    />
                                </View>

                                {/* Password Input */}
                                <View style={styles.section}>
                                    <Text style={styles.label}>ENCRYPTION KEY</Text>
                                    <View style={styles.inputRow}>
                                        <Ionicons name="key-outline" size={20} color="#06b6d4" style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.inputField}
                                            placeholder="Password"
                                            placeholderTextColor="#475569"
                                            secureTextEntry={!showPassword}
                                            value={password}
                                            onChangeText={setPassword}
                                            textContentType="oneTimeCode"
                                            autoComplete="off"
                                            autoCorrect={false}
                                            spellCheck={false}
                                            editable={!loading}
                                        />
                                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                            <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#64748b" />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Max Views Input */}
                                <View style={styles.section}>
                                    <Text style={styles.label}>MAX VIEWS</Text>
                                    <View style={styles.inputRow}>
                                        <Ionicons name="eye-outline" size={20} color="#06b6d4" style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.inputField}
                                            placeholder="Default: 1 view (Self-destruct)"
                                            placeholderTextColor="#475569"
                                            keyboardType="numeric"
                                            value={maxViews}
                                            onChangeText={setMaxViews}
                                            textContentType="none"
                                            editable={!loading}
                                        />
                                    </View>
                                    <Text style={styles.helperTextDiscreet}>
                                        Note: Secrets auto-delete after 1 hour or when max views are reached.
                                    </Text>
                                </View>

                                {/* Error Display for Encrypt */}
                                {errorMsg ? (
                                    <View style={styles.errorBox}>
                                        <Text style={styles.errorText}>ERROR: {errorMsg}</Text>
                                    </View>
                                ) : null}

                                {/* Result or Button */}
                                {generatedLink ? (
                                    <View style={styles.resultBox}>
                                        <Text style={styles.resultLabel}>SECRET ID GENERATED</Text>
                                        <View style={styles.linkRow}>
                                            <TextInput
                                                style={styles.linkText}
                                                value={generatedLink}
                                                editable={false}
                                                selectTextOnFocus
                                            />
                                            <TouchableOpacity onPress={handleCopy} style={styles.copyBtn}>
                                                <Ionicons name="copy-outline" size={18} color="#fff" />
                                            </TouchableOpacity>
                                        </View>
                                        <Text style={styles.helperText}>Share this ID with the recipient.</Text>

                                        {generatedImage && (
                                            <TouchableOpacity
                                                style={[styles.downloadBtn, loading && styles.actionBtnDisabled]}
                                                onPress={handleDownloadImage}
                                                disabled={loading}
                                            >
                                                <Ionicons name="download-outline" size={18} color="#000" style={{ marginRight: 8 }} />
                                                <Text style={styles.downloadBtnTxt}>DOWNLOAD SECURE IMAGE</Text>
                                            </TouchableOpacity>
                                        )}

                                        <TouchableOpacity
                                            style={styles.encryptAnotherBtn}
                                            onPress={handleEncryptAnother}
                                        >
                                            <Ionicons name="add-circle-outline" size={18} color="#06b6d4" style={{ marginRight: 8 }} />
                                            <Text style={styles.encryptAnotherBtnTxt}>ENCRYPT ANOTHER</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <TouchableOpacity
                                        style={[styles.actionBtn, loading && styles.actionBtnDisabled]}
                                        onPress={handleGenerate}
                                        activeOpacity={0.8}
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <ActivityIndicator color="#0B0F1A" />
                                        ) : (
                                            <>
                                                <Text style={styles.actionBtnTxt}>ENCRYPT DATA</Text>
                                                <Ionicons name="lock-closed" size={18} color="#000" style={{ marginLeft: 8 }} />
                                            </>
                                        )}
                                    </TouchableOpacity>
                                )}

                            </View>
                        ) : (
                            // Decrypt Mode
                            <View style={styles.formFill}>
                                {/* Toggle Reveal Mode */}
                                <View style={styles.toggleRow}>
                                    <TouchableOpacity
                                        style={[styles.toggleBtn, !isFileDecrypt && styles.toggleActive]}
                                        onPress={() => setIsFileDecrypt(false)}
                                    >
                                        <Text style={[styles.toggleTxt, !isFileDecrypt && styles.toggleTxtActive]}>ID REVEAL</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.toggleBtn, isFileDecrypt && styles.toggleActive]}
                                        onPress={() => setIsFileDecrypt(true)}
                                    >
                                        <Text style={[styles.toggleTxt, isFileDecrypt && styles.toggleTxtActive]}>DECRYPT FROM FILE</Text>
                                    </TouchableOpacity>
                                </View>

                                {isFileDecrypt ? (
                                    <View style={styles.section}>
                                        <Text style={styles.label}>SECURE IMAGE</Text>
                                        <TouchableOpacity style={styles.fileUploadArea} onPress={pickDecryptFile} disabled={loading}>
                                            {selectedFile ? (
                                                <Image source={{ uri: selectedFile }} style={styles.previewImage} />
                                            ) : (
                                                <View style={styles.uploadPlaceholder}>
                                                    <View style={[styles.uploadIconCircle, { borderColor: '#ec4899', shadowColor: '#ec4899' }]}>
                                                        <Ionicons name="image-outline" size={32} color="#ec4899" />
                                                    </View>
                                                    <Text style={styles.uploadHint}>SELECT CYPHER-SNAP IMAGE</Text>
                                                </View>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <View style={styles.section}>
                                        <Text style={styles.label}>SOURCE ID</Text>
                                        <TextInput
                                            style={styles.inputStandard}
                                            placeholder="Paste secret ID..."
                                            placeholderTextColor="#475569"
                                            value={decryptLink}
                                            onChangeText={setDecryptLink}
                                            textContentType="none"
                                            autoComplete="off"
                                            autoCorrect={false}
                                            spellCheck={false}
                                            editable={!loading}
                                        />
                                    </View>
                                )}

                                <View style={styles.section}>
                                    <Text style={styles.label}>DECRYPTION KEY</Text>
                                    <View style={[styles.inputRow, { borderColor: '#ec4899' }]}>
                                        <Ionicons name="key-outline" size={20} color="#ec4899" style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.inputField}
                                            placeholder="Passkey"
                                            placeholderTextColor="#475569"
                                            secureTextEntry={!showPassword}
                                            value={decryptPassword}
                                            onChangeText={setDecryptPassword}
                                            textContentType="oneTimeCode"
                                            autoComplete="off"
                                            autoCorrect={false}
                                            spellCheck={false}
                                            editable={!loading}
                                        />
                                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                            <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#64748b" />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Error Display for Decrypt */}
                                {errorMsg ? (
                                    <View style={styles.errorBox}>
                                        <Text style={styles.errorText}>ERROR: {errorMsg}</Text>
                                    </View>
                                ) : null}

                                {/* Result Area */}
                                {decryptedResult ? (
                                    <View style={styles.decryptResult}>
                                        <Text style={styles.decryptTitle}>DECRYPTED PAYLOAD</Text>
                                        <Text style={styles.decryptMsg}>{decryptedResult.message}</Text>
                                        {decryptedResult.image && (
                                            <Image source={{ uri: decryptedResult.image }} style={styles.decryptImg} />
                                        )}
                                        <TouchableOpacity
                                            style={styles.decryptAnotherBtn}
                                            onPress={handleDecryptAnother}
                                        >
                                            <Ionicons name="refresh-outline" size={18} color="#ec4899" style={{ marginRight: 8 }} />
                                            <Text style={styles.decryptAnotherBtnTxt}>DECRYPT ANOTHER</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    // Spacer
                                    <View style={{ flex: 1, justifyContent: 'flex-end', minHeight: 100 }}>
                                        <TouchableOpacity
                                            style={[styles.actionBtn, { backgroundColor: '#ec4899' }, loading && styles.actionBtnDisabled]}
                                            onPress={handleDecrypt}
                                            activeOpacity={0.8}
                                            disabled={loading}
                                        >
                                            {loading ? (
                                                <ActivityIndicator color="#0B0F1A" />
                                            ) : (
                                                <>
                                                    <Text style={styles.actionBtnTxt}>UNLOCK & REVEAL</Text>
                                                    <Ionicons name="open-outline" size={18} color="#000" style={{ marginLeft: 8 }} />
                                                </>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        )}
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0B0F1A',
    },
    flexContainer: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        letterSpacing: 1,
    },
    headerSubtitle: {
        fontSize: 10,
        color: '#06b6d4',
        letterSpacing: 0.5,
        marginTop: 2,
    },
    powerBtn: {
        padding: 10,
        borderRadius: 12,
        backgroundColor: '#1E1E2E',
        borderWidth: 1,
        borderColor: '#334155',
    },
    cardContainer: {
        flex: 1,
        backgroundColor: '#161B2E',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        marginHorizontal: 0,
        paddingHorizontal: 24,
        paddingTop: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 20,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 100, // Increased for better visibility of results at bottom
    },

    // Tabs
    tabRow: {
        flexDirection: 'row',
        backgroundColor: '#0B0F1A',
        borderRadius: 16,
        padding: 6,
        marginBottom: 24,
    },
    tabBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    tabActive: {
        backgroundColor: '#1E293B',
        borderWidth: 1,
        borderColor: '#334155',
    },
    tabTxt: {
        color: '#64748b',
        fontWeight: '700',
        fontSize: 12,
    },
    tabTxtActive: {
        color: '#fff',
    },

    formFill: {
        flex: 1,
        gap: 20,
    },

    // Label
    label: {
        fontSize: 12, // Slightly larger
        color: '#94a3b8',
        fontWeight: '800',
        marginBottom: 8,
        letterSpacing: 1.5,
    },

    // Flexible Image Section
    flexSection: {
        flex: 1,
        minHeight: 180, // Default comfortable height
    },
    uploadArea: {
        flex: 1,
        minHeight: 180,
        backgroundColor: '#0B0F1A',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#334155',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    uploadPlaceholder: {
        alignItems: 'center',
        gap: 12,
    },
    uploadIconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#161B2E',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#06b6d4',
        shadowColor: '#06b6d4',
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    uploadHint: {
        color: '#64748b',
        fontSize: 12,
        fontWeight: '600',
        letterSpacing: 1,
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    refreshIcon: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        backgroundColor: 'rgba(0,0,0,0.7)',
        padding: 8,
        borderRadius: 20,
    },

    // Inputs
    section: {
        // Standard fixed height sections
    },
    inputMessage: {
        backgroundColor: '#0B0F1A',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 16,
        padding: 16,
        height: 80,
        textAlignVertical: 'top',
        color: '#fff',
        fontSize: 14,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0B0F1A',
        borderWidth: 1,
        borderColor: '#06b6d4',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 56,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    },
    inputIcon: {
        marginRight: 12,
    },
    inputField: {
        flex: 1,
        color: '#fff',
        fontSize: 14,
        height: '100%',
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    },
    inputStandard: {
        backgroundColor: '#0B0F1A',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 56, // Consistent height
        color: '#fff',
        fontSize: 14,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    },

    // Button
    actionBtn: {
        backgroundColor: '#06b6d4',
        height: 56,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#06b6d4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        marginTop: 10,
    },
    actionBtnDisabled: {
        backgroundColor: '#475569',
        opacity: 0.7,
    },
    actionBtnTxt: {
        color: '#000',
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 1,
    },

    // Result
    resultBox: {
        backgroundColor: 'rgba(6, 182, 212, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(6, 182, 212, 0.2)',
        borderRadius: 20,
        padding: 20, // More breathing room
        marginTop: 20,
        marginBottom: 20,
    },
    resultLabel: {
        color: '#06b6d4',
        fontSize: 11, // Match new label size
        fontWeight: '900',
        marginBottom: 12,
        letterSpacing: 1.5,
        textAlign: 'center',
    },
    linkRow: {
        flexDirection: 'row',
        backgroundColor: '#0B0F1A',
        borderRadius: 12,
        padding: 0,
        borderWidth: 1,
        borderColor: '#334155',
        overflow: 'hidden',
        height: 56, // Consistent height
    },
    linkText: {
        flex: 1,
        color: '#fff',
        paddingHorizontal: 16,
        fontSize: 14,
        height: '100%',
    },
    helperText: {
        color: '#64748b',
        fontSize: 10,
        marginTop: 8,
        textAlign: 'center',
    },
    helperTextDiscreet: {
        color: '#64748b',
        fontSize: 10,
        marginTop: 6,
        fontStyle: 'italic',
    },
    copyBtn: {
        width: 48,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#1E293B',
        borderLeftWidth: 1,
        borderLeftColor: '#334155',
    },

    // Decrypt Result
    decryptResult: {
        backgroundColor: 'rgba(236, 72, 153, 0.1)',
        borderColor: 'rgba(236, 72, 153, 0.3)',
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
        flex: 1,
    },
    decryptTitle: {
        color: '#ec4899',
        fontWeight: '800',
        marginBottom: 12,
        letterSpacing: 1,
    },
    decryptMsg: {
        color: '#fff',
        fontSize: 16,
        marginBottom: 16,
    },
    decryptImg: {
        width: '100%',
        height: 200,
        borderRadius: 12,
        resizeMode: 'cover',
    },

    // Error
    errorBox: {
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderWidth: 1,
        borderColor: '#ef4444',
        borderRadius: 12,
        padding: 12,
        marginBottom: 10,
    },
    errorText: {
        color: '#ef4444',
        fontSize: 12,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    downloadBtn: {
        backgroundColor: '#06b6d4',
        height: 48,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 16,
    },
    downloadBtnTxt: {
        color: '#000',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    toggleRow: {
        flexDirection: 'row',
        backgroundColor: '#0B0F1A',
        borderRadius: 12,
        padding: 4,
        marginBottom: 8,
    },
    toggleBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    toggleActive: {
        backgroundColor: '#1E293B',
        borderWidth: 1,
        borderColor: '#334155',
    },
    toggleTxt: {
        color: '#64748b',
        fontWeight: '700',
        fontSize: 11,
    },
    toggleTxtActive: {
        color: '#fff',
    },
    fileUploadArea: {
        height: 150,
        backgroundColor: '#0B0F1A',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#334155',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    decryptAnotherBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 20,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#ec4899',
        backgroundColor: 'rgba(236, 72, 153, 0.05)',
    },
    decryptAnotherBtnTxt: {
        color: '#ec4899',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    encryptAnotherBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.05)',
    },
    encryptAnotherBtnTxt: {
        color: '#06b6d4',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.5,
    }
});
