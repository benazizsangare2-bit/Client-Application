import CustomBottomTabs from "@/navigation/customtab";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet } from "react-native";

const _layout = () => {
  return (
    <Tabs
      tabBar={(props) => <CustomBottomTabs {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          display: Platform.OS === "android" ? "flex" : "none",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: "transactions",
          headerShown: false,
        }}
      />
    </Tabs>
  );
};

export default _layout;

const styles = StyleSheet.create({});
