import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function Registration() {
  const router = useRouter();

  const handlesignup = () => {
    router.replace("login" as any);
  };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setconfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);

  // Frontend validation
  const validateForm = () => {
    if (!fullName) {
      Alert.alert("Error", "Please enter your full name");
      return false;
    }
    if (!email) {
      Alert.alert("Error", "Please enter your email address");
      return false;
    }
    if (!phoneNumber) {
      Alert.alert("Error", "Please enter your phone number");
      return false;
    }
    if (!password) {
      Alert.alert("Error", "Please enter a password");
      return false;
    }
    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters long");
      return false;
    }
    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return false;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert("Error", "Please enter a valid email address");
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    // Frontend validation first
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      // Generate device info
      const deviceId = Constants.installationId || "unknown-device";
      const deviceName =
        `${Device.manufacturer} ${Device.modelName}` || "Mobile Device";

      console.log("📝 REGISTRATION - Device Info:", {
        installationId: Constants.installationId,
        modelId: Device.modelId,
        selectedDeviceId: deviceId,
        deviceName: deviceName,
      });

      console.log(
        "📝 REGISTRATION - Sending request with device_id:",
        deviceId
      );

      // Add timeout functionality
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      // Send to backend with correct field names
      const response = await fetch(
        "http://192.168.1.87:5050/api/client/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name: fullName,
            email: email,
            password: password,
            phone_number: phoneNumber,
            device_id: deviceId,
            device_name: deviceName,
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json();

        // User-friendly error messages
        let userFriendlyMessage = "Registration failed. Please try again.";

        if (errorData.error) {
          const error = errorData.error.toLowerCase();

          if (error.includes("password") && error.includes("min")) {
            userFriendlyMessage =
              "Password must be at least 6 characters long. Please choose a stronger password.";
          } else if (error.includes("user already exists")) {
            userFriendlyMessage =
              "This email is already registered. Please use a different email or login to your account.";
          } else if (error.includes("email")) {
            userFriendlyMessage = "Please enter a valid email address.";
          } else if (error.includes("phone")) {
            userFriendlyMessage = "Please enter a valid phone number.";
          } else if (
            error.includes("full_name") ||
            error.includes("full name")
          ) {
            userFriendlyMessage = "Please enter your full name.";
          } else if (error.includes("database error")) {
            userFriendlyMessage = "Server error. Please try again later.";
          } else {
            userFriendlyMessage = errorData.error;
          }
        }

        throw new Error(userFriendlyMessage);
      }

      const data = await response.json();

      Alert.alert(
        "Registration Successful",
        "Your account has been created successfully! Please wait for device verification before you can login."
      );

      // Navigate to login after successful registration
      router.replace("/login");
    } catch (error: any) {
      let errorMessage = error.message;

      // Network and timeout errors
      if (error.name === "AbortError") {
        errorMessage =
          "Request timed out. Please check your network connection and try again.";
      } else if (error.message.includes("Failed to fetch")) {
        errorMessage =
          "Network error. Please check your internet connection and try again.";
      }

      Alert.alert("Registration Failed", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      // Mock Google sign in
      Alert.alert("Success", "Logged in with Google (Mock)");
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.maincontainer} behavior="padding">
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Section */}
        <View style={styles.container1}>
          <Image
            source={require("@/assets/images/creditLogo1.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Register</Text>
          <Text style={styles.subtitle}>Create your account</Text>
        </View>

        {/* Bottom Section */}
        <View style={styles.container2}>
          {/* Full Name Field with Label */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor="#aaa"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
            />
          </View>

          {/* Email Field with Label */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email address"
              placeholderTextColor="#aaa"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              autoComplete="email"
            />
          </View>

          {/* Phone Number Field with Label */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your phone number"
              placeholderTextColor="#aaa"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              autoComplete="tel"
            />
          </View>

          {/* Password Field with Label */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter password (min. 6 characters)"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              autoCapitalize="none"
              autoComplete="password-new"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirm Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Confirm your password"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setconfirmPassword}
              autoCapitalize="none"
              autoComplete="password-new"
            />
          </View>

          {/* Password requirement hint */}
          <View style={styles.passwordHint}>
            <Text style={styles.passwordHintText}>
              🔒 Password must be at least 6 characters long
            </Text>
          </View>

          {/* Register Button */}
          <TouchableOpacity
            style={[styles.registerBtn, loading && styles.registerBtnDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.registerText}>
              {loading ? "Creating account..." : "Create Account"}
            </Text>
          </TouchableOpacity>

          {/* OR Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.orText}>or register with</Text>
            <View style={styles.line} />
          </View>

          {/* Social Buttons */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              onPress={handlesignup}
              style={[styles.socialBtn, loading && styles.socialBtnDisabled]}
              disabled={loading}
            >
              <Ionicons name="logo-facebook" size={20} color="#3b5998" />
              <Text style={styles.socialText}>Facebook</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleGoogleSignIn}
              style={[styles.socialBtn, loading && styles.socialBtnDisabled]}
              disabled={loading}
            >
              <Ionicons name="logo-google" size={20} color="#db4437" />
              <Text style={styles.socialText}>Google</Text>
            </TouchableOpacity>
          </View>

          {/* Login link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={handlesignup} disabled={loading}>
              <Text
                style={[
                  styles.footerLink,
                  loading && styles.footerLinkDisabled,
                ]}
              >
                Login
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  maincontainer: {
    flex: 1,
    backgroundColor: "#00a86b",
  },
  container1: {
    flex: 1,
    justifyContent: "center",
    alignItems: "flex-start",
    padding: 20,
    paddingBottom: 40,
    backgroundColor: "#00a86b",
  },
  logo: {
    width: 150,
    height: 120,
  },
  title: {
    fontSize: 40,
    color: "#fff",
    fontWeight: "bold",
  },
  subtitle: {
    paddingTop: 5,
    fontSize: 20,
    color: "#fff",
  },
  container2: {
    flex: 2.3,
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 25,
    paddingTop: 40,
  },
  inputGroup: {
    marginBottom: 20,
    position: "relative",
  },
  inputLabel: {
    position: "absolute",
    top: -10,
    left: 14,
    backgroundColor: "#fff",
    paddingHorizontal: 6,
    fontSize: 13,
    color: "#333",
    zIndex: 1,
    fontWeight: "500",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 30,
    paddingHorizontal: 14,
    paddingVertical: 20,
    fontSize: 14,
    backgroundColor: "#fff",
    color: "#000",
  },
  passwordHint: {
    marginTop: -10,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  passwordHintText: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
  },
  registerBtn: {
    backgroundColor: "#00a86b",
    paddingVertical: 14,
    borderRadius: 25,
    marginTop: 10,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  registerBtnDisabled: {
    backgroundColor: "#80d4b5",
    opacity: 0.7,
  },
  registerText: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    fontSize: 16,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#ddd",
  },
  orText: {
    marginHorizontal: 10,
    color: "#666",
    fontSize: 13,
  },
  socialRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8f8f8",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    width: "48%",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#eee",
  },
  socialBtnDisabled: {
    opacity: 0.5,
  },
  socialText: {
    marginLeft: 8,
    fontSize: 13,
    color: "#333",
  },
  footer: {
    marginTop: 25,
    flexDirection: "row",
    justifyContent: "center",
  },
  footerText: {
    fontSize: 13,
    color: "#444",
  },
  footerLink: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#00a86b",
  },
  footerLinkDisabled: {
    opacity: 0.5,
  },
  scrollContainer: {
    flexGrow: 1,
  },
});
