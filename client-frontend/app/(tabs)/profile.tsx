import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const API_BASE = "http://192.168.1.87:5050/api";

interface User {
  id: string;
  email: string;
  full_name: string;
  balance: number;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  created_at: string;
}

const Profile = () => {
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadUser();
    fetchTransactions();
  }, []);

  const loadUser = async () => {
    try {
      const info = await AsyncStorage.getItem("userInfo");
      if (info) setUser(JSON.parse(info));
    } catch (error) {
      console.error("Failed to load user:", error);
    }
  };

  const fetchTransactions = async () => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      if (!token) return router.replace("/login");

      const res = await fetch(`${API_BASE}/client/transactions?limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
      }
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadUser();
    fetchTransactions();
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.multiRemove(["userToken", "userInfo"]);
          router.replace("/login");
        },
      },
    ]);
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Image
          source={{
            uri: "https://url" + (user?.full_name || "User"),
          }}
          style={styles.avatar}
        />
        <Text style={styles.name}>{user?.full_name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Balance */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Current Balance</Text>
        <Text style={styles.balanceValue}>
          {user ? formatCurrency(user.balance) : "$0.00"}
        </Text>
      </View>

      {/* Transactions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        {transactions.length === 0 ? (
          <Text style={styles.emptyText}>No recent transactions</Text>
        ) : (
          transactions.map((tx) => (
            <View key={tx.id} style={styles.transactionItem}>
              <Ionicons
                name={
                  tx.type === "credit" ? "arrow-down-circle" : "arrow-up-circle"
                }
                size={24}
                color={tx.type === "credit" ? "#34C759" : "#FF3B30"}
              />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.txDescription}>{tx.description}</Text>
                <Text style={styles.txDate}>{formatDate(tx.created_at)}</Text>
              </View>
              <Text
                style={[
                  styles.txAmount,
                  { color: tx.type === "credit" ? "#34C759" : "#FF3B30" },
                ]}
              >
                {tx.type === "credit" ? "+" : "-"}
                {formatCurrency(tx.amount)}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="white" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

export default Profile;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f9f9" },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  header: {
    alignItems: "center",
    paddingVertical: 30,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 3,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 60,
    marginBottom: 10,
  },
  name: {
    fontSize: 20,
    fontWeight: "700",
    color: "#222",
  },
  email: {
    fontSize: 14,
    color: "#666",
  },

  balanceCard: {
    backgroundColor: "#007AFF",
    margin: 20,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
  },
  balanceLabel: {
    color: "#fff",
    opacity: 0.8,
    fontSize: 14,
  },
  balanceValue: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "700",
    marginTop: 5,
  },

  section: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 12,
    padding: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 10,
  },
  emptyText: {
    textAlign: "center",
    color: "#999",
    paddingVertical: 10,
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomColor: "#eee",
    borderBottomWidth: 1,
  },
  txDescription: {
    fontSize: 15,
    color: "#222",
  },
  txDate: {
    fontSize: 12,
    color: "#999",
  },
  txAmount: {
    fontSize: 16,
    fontWeight: "600",
  },

  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF3B30",
    marginHorizontal: 20,
    marginVertical: 30,
    borderRadius: 12,
    justifyContent: "center",
    padding: 12,
  },
  logoutText: {
    color: "white",
    fontWeight: "600",
    marginLeft: 8,
    fontSize: 16,
  },
});
