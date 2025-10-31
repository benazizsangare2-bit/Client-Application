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

export default function WithdrawScreen() {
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

  const handleWithdraw = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    const withdrawAmount = parseFloat(amount);

    if (withdrawAmount > currentBalance) {
      Alert.alert(
        "Insufficient Balance",
        `You cannot withdraw RWF${withdrawAmount.toFixed(
          2
        )}. Your current balance is RWF${currentBalance.toFixed(2)}.`
      );
      return;
    }

    if (!description.trim()) {
      Alert.alert("Error", "Please enter a description");
      return;
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("userToken");

      const response = await fetch(`${API_BASE}/client/withdraw`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: withdrawAmount,
          description: description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Withdrawal failed");
      }

      Alert.alert(
        "Withdrawal Successful",
        `RWF${withdrawAmount.toFixed(2)} has been withdrawn from your account.`,
        [
          {
            text: "OK",
            onPress: () => {
              router.back();
              // Refresh the home screen data
              router.replace("/(tabs)");
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert("Withdrawal Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [10, 25, 50, 100, 200, 500];

  // Calculate suggested amounts based on current balance
  const getSuggestedAmounts = (): number[] => {
    const suggestions: number[] = [];

    // Add fixed amounts that are less than current balance
    quickAmounts.forEach((amt) => {
      if (amt <= currentBalance) {
        suggestions.push(amt);
      }
    });

    // Add percentage-based suggestions
    const percentages = [0.25, 0.5, 0.75, 1]; // 25%, 50%, 75%, 100%
    percentages.forEach((percent) => {
      const calculatedAmount = Math.floor(currentBalance * percent);
      if (
        calculatedAmount > 0 &&
        calculatedAmount <= currentBalance &&
        !suggestions.includes(calculatedAmount)
      ) {
        suggestions.push(calculatedAmount);
      }
    });

    // Return unique values and sort
    return [...new Set(suggestions)].sort((a, b) => a - b).slice(0, 6);
  };

  const suggestedAmounts = getSuggestedAmounts();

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
          <Text style={styles.title}>Withdraw Money</Text>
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
          <Text style={styles.inputLabel}>Amount to Withdraw</Text>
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
          <Text style={styles.quickAmountsLabel}>Suggested Amounts</Text>
          <View style={styles.quickAmountsGrid}>
            {suggestedAmounts.map((suggestedAmount) => (
              <TouchableOpacity
                key={suggestedAmount}
                style={[
                  styles.quickAmountButton,
                  suggestedAmount > currentBalance &&
                    styles.quickAmountButtonDisabled,
                ]}
                onPress={() => setAmount(suggestedAmount.toString())}
                disabled={suggestedAmount > currentBalance}
              >
                <Text
                  style={[
                    styles.quickAmountText,
                    suggestedAmount > currentBalance &&
                      styles.quickAmountTextDisabled,
                  ]}
                >
                  RWF{suggestedAmount}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description Input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Description</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="e.g., Cash withdrawal, Transfer to bank"
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>

        {/* Balance Validation Warning */}
        {amount && parseFloat(amount) > currentBalance && (
          <View style={styles.warningCard}>
            <Ionicons name="warning" size={20} color="#ff6b35" />
            <Text style={styles.warningText}>
              Insufficient balance. You can withdraw up to RWF
              {currentBalance.toFixed(2)}
            </Text>
          </View>
        )}

        {/* Low Balance Warning */}
        {currentBalance > 0 && currentBalance < 50 && (
          <View style={styles.lowBalanceWarning}>
            <Ionicons name="alert-circle" size={16} color="#ff6b35" />
            <Text style={styles.lowBalanceText}>
              Your balance is getting low
            </Text>
          </View>
        )}

        {/* Withdraw Button */}
        <TouchableOpacity
          style={[
            styles.withdrawButton,
            (!amount ||
              parseFloat(amount) <= 0 ||
              parseFloat(amount) > currentBalance ||
              !description.trim() ||
              loading) &&
              styles.withdrawButtonDisabled,
          ]}
          onPress={handleWithdraw}
          disabled={
            !amount ||
            parseFloat(amount) <= 0 ||
            parseFloat(amount) > currentBalance ||
            !description.trim() ||
            loading
          }
        >
          <Text style={styles.withdrawButtonText}>
            {loading ? "Processing..." : `Withdraw RWF${amount || "0.00"}`}
          </Text>
        </TouchableOpacity>

        {/* Security Note */}
        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark" size={16} color="#00a86b" />
          <Text style={styles.securityText}>
            Your withdrawal is secure and processed immediately
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
  },
  placeholder: {
    width: 40,
  },
  balanceCard: {
    backgroundColor: "#f8f9fa",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  balanceLabel: {
    fontSize: 16,
    color: "#6c757d",
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#000",
  },
  inputSection: {
    marginBottom: 24,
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
    borderWidth: 2,
    borderColor: "#e9ecef",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
  },
  quickAmountsLabel: {
    fontSize: 14,
    color: "#6c757d",
    marginTop: 16,
    marginBottom: 12,
  },
  quickAmountsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickAmountButton: {
    backgroundColor: "#f8f9fa",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  quickAmountButtonDisabled: {
    backgroundColor: "#f8f9fa",
    opacity: 0.5,
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  quickAmountTextDisabled: {
    color: "#6c757d",
  },
  descriptionInput: {
    borderWidth: 2,
    borderColor: "#e9ecef",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    fontSize: 16,
    color: "#000",
    minHeight: 80,
    textAlignVertical: "top",
  },
  warningCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff3cd",
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ffeaa7",
    marginBottom: 16,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: "#856404",
    fontWeight: "500",
  },
  lowBalanceWarning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8d7da",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#f5c6cb",
    marginBottom: 16,
    gap: 8,
  },
  lowBalanceText: {
    fontSize: 14,
    color: "#721c24",
    fontWeight: "500",
  },
  withdrawButton: {
    backgroundColor: "#dc3545",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  withdrawButtonDisabled: {
    backgroundColor: "#6c757d",
    opacity: 0.6,
  },
  withdrawButtonText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  securityText: {
    fontSize: 14,
    color: "#00a86b",
    fontWeight: "500",
  },
});
