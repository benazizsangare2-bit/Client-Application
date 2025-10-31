import React from "react";
import { StyleSheet, Text, View } from "react-native";

const Transactions = () => {
  return (
    <View
      style={{
        flex: 1,
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text style={{ color: "#be0000", fontWeight: "bold", fontSize: 20 }}>
        Screen used
      </Text>
      <Text style={{ color: "#be0000", fontWeight: "bold", fontSize: 20 }}>
        to display transaction data.
      </Text>
    </View>
  );
};

export default Transactions;

const styles = StyleSheet.create({});
