import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handlesignup = () => router.replace("registration" as any);
  const handlegototabs = () => router.replace("/(tabs)");

  const handleLogin = async () => {
    try {
      setLoading(true);

      // Get device ID - you need to install expo-device
      const deviceId = Constants.installationId || "unknown-device"; // Fallback const deviceName = `${Device.manufacturer ?? "Unknown"} ${Device.modelName ?? "Unknown"}`;
      const deviceName = `${Device.manufacturer ?? "Unknown"} ${
        Device.modelName ?? "Unknown"
      }`;

      console.log("🔐 LOGIN - Device Info:", {
        modelId: Device.modelId,
        modelName: Device.modelName,
        manufacturer: Device.manufacturer,
        osBuildId: Device.osBuildId,
        selectedDeviceId: deviceId,
        deviceName,
      });

      console.log("🔐 LOGIN - Sending request with device_id:", deviceId);

      // Send login credentials to backend WITH device_id
      const response = await fetch(
        "http://192.168.1.87:5050/api/client/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            device_id: deviceId,
            device_name: deviceName,
          }),
        }
      );

      // If login fails, extract error message
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Login failed");
      }

      const data = await response.json();

      // ✅ Check if device verification is required
      if (data.requires_verification) {
        Alert.alert(
          "Verification Required",
          "Your device needs admin verification before you can access your account."
        );
        return;
      }

      // ✅ Save JWT token and user info in AsyncStorage
      await AsyncStorage.setItem("userToken", data.token);
      await AsyncStorage.setItem("userInfo", JSON.stringify(data.user));

      Alert.alert("Success", "Logged in successfully");
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Login Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    Alert.alert("Success", "Logged in with Google (Mock)");
    router.replace("/(tabs)");
  };

  return (
    <KeyboardAvoidingView style={styles.maincontainer} behavior="padding">
      <View style={styles.container1}>
        <Image
          source={require("@/assets/images/creditLogo1.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>Sign in to your Account</Text>
      </View>

      <View style={styles.container2}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="#aaa"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="#aaa"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <TouchableOpacity style={{ alignSelf: "flex-end", marginBottom: 20 }}>
          <Text style={styles.forgot}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.loginBtn}
          onPress={handleLogin}
          disabled={loading}
        >
          <Text style={styles.loginText}>
            {loading ? "Logging in..." : "Login"}
          </Text>
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.line} />
          <Text style={styles.orText}>or login with</Text>
          <View style={styles.line} />
        </View>

        <View style={styles.socialRow}>
          <TouchableOpacity onPress={handlegototabs} style={styles.socialBtn}>
            <Ionicons name="logo-facebook" size={20} color="#3b5998" />
            <Text style={styles.socialText}>Facebook</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleGoogleLogin}
            style={styles.socialBtn}
            disabled={loading}
          >
            <Ionicons name="logo-google" size={20} color="#db4437" />
            <Text style={styles.socialText}>Google</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={handlesignup}>
            <Text style={styles.footerLink}>Register</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default Login;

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
  container2: {
    flex: 2.3,
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 25,
    paddingTop: 40,
  },
  inputGroup: {
    marginBottom: 25,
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
  forgot: {
    fontSize: 13,
    color: "#00a86b",
    fontWeight: "500",
  },
  loginBtn: {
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
  loginText: {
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
});
