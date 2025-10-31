import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_BASE = "http://192.168.1.87:5050/api";

export default function DepositScreen() {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [currentBalance, setCurrentBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      const response = await fetch(`${API_BASE}/client/balance`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentBalance(data.balance);
      }
    } catch (error) {
      console.error("Failed to fetch balance:", error);
    }
  };

  const handleDeposit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    if (!description.trim()) {
      Alert.alert("Error", "Please enter a description");
      return;
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("userToken");

      console.log("🔐 Full token:", token);
      console.log("📏 Token length:", token?.length);
      console.log("🌐 API Base URL:", API_BASE);

      console.log(
        "🔐 Making deposit request with token:",
        token?.substring(0, 50) + "..."
      );
      console.log("📦 Request payload:", {
        amount: parseFloat(amount),
        description: description.trim(),
      });
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      console.log("📨 Request headers:", headers);
      console.log("📦 Request payload:", {
        amount: parseFloat(amount),
        description: description.trim(),
      });

      const response = await fetch(`${API_BASE}/client/deposit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          description: description.trim(),
        }),
      });

      console.log("📡 Response status:", response.status);

      const data = await response.json();
      console.log("📨 Response data:", data);

      if (!response.ok) {
        // More detailed error message
        const errorMessage =
          data.error ||
          data.message ||
          `HTTP ${response.status}: Deposit failed`;
        throw new Error(errorMessage);
      }

      Alert.alert(
        "Deposit Successful",
        `$${parseFloat(amount).toFixed(2)} has been deposited to your account.`,
        [
          {
            text: "OK",
            onPress: () => {
              router.back();
              router.replace("/(tabs)");
            },
          },
        ]
      );
    } catch (error: any) {
      console.error("💥 Deposit error:", error);
      Alert.alert("Deposit Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [10, 25, 50, 100, 200, 500];

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.title}>Deposit Money</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Current Balance */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Current Balance</Text>
          <Text style={styles.balanceAmount}>
            RWF{currentBalance.toFixed(2)}
          </Text>
        </View>

        {/* Amount Input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Amount to Deposit</Text>
          <View style={styles.amountInputContainer}>
            <Text style={styles.currencySymbol}>RWF</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0.00"
              placeholderTextColor="#999"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              autoFocus
            />
          </View>

          {/* Quick Amount Buttons */}
          <Text style={styles.quickAmountsLabel}>Quick Select</Text>
          <View style={styles.quickAmountsGrid}>
            {quickAmounts.map((quickAmount) => (
              <TouchableOpacity
                key={quickAmount}
                style={styles.quickAmountButton}
                onPress={() => setAmount(quickAmount.toString())}
              >
                <Text style={styles.quickAmountText}>RWF{quickAmount}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description Input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Description</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="e.g., Bank transfer, Cash deposit"
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>

        {/* Deposit Button */}
        <TouchableOpacity
          style={[
            styles.depositButton,
            (!amount ||
              parseFloat(amount) <= 0 ||
              !description.trim() ||
              loading) &&
              styles.depositButtonDisabled,
          ]}
          onPress={handleDeposit}
          disabled={
            !amount || parseFloat(amount) <= 0 || !description.trim() || loading
          }
        >
          <Text style={styles.depositButtonText}>
            {loading ? "Processing..." : `Deposit RWF${amount || "0.00"}`}
          </Text>
        </TouchableOpacity>

        {/* Security Note */}
        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark" size={16} color="#00a86b" />
          <Text style={styles.securityText}>
            Your deposit is secure and will reflect immediately
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#fff",
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  placeholder: {
    width: 40,
  },
  balanceCard: {
    margin: 20,
    padding: 20,
    backgroundColor: "#00a86b",
    borderRadius: 12,
    alignItems: "center",
  },
  balanceLabel: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  inputSection: {
    margin: 20,
    marginTop: 0,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  amountInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000",
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: "bold",
    color: "#000",
    paddingVertical: 16,
  },
  quickAmountsLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  quickAmountsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  quickAmountButton: {
    width: "30%",
    padding: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  descriptionInput: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: "top",
  },
  depositButton: {
    margin: 20,
    padding: 18,
    backgroundColor: "#00a86b",
    borderRadius: 12,
    alignItems: "center",
  },
  depositButtonDisabled: {
    backgroundColor: "#ccc",
  },
  depositButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingHorizontal: 20,
  },
  securityText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 6,
  },
});
