import { Ionicons } from "@expo/vector-icons";
import Entypo from "@expo/vector-icons/Entypo";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useEffect, useRef } from "react";
import { Animated, Platform, Text, TouchableOpacity, View } from "react-native";

const ICONS: Record<string, (color: string, size?: number) => React.ReactNode> =
  {
    index: (color, size = 24) => (
      <FontAwesome name="home" size={size} color={color} />
    ),
    profile: (color, size = 24) => (
      <MaterialIcons name="local-offer" size={size} color={color} />
    ),
    transactions: (color, size = 24) => (
      <Entypo name="plus" size={size} color={color} />
    ),
  };

const FOCUSED_ICONS: Record<
  string,
  (color: string, size?: number) => React.ReactNode
> = {
  index: (color, size = 24) => (
    <FontAwesome name="home" size={size} color={color} />
  ),
  profile: (color, size = 24) => (
    <MaterialIcons name="local-offer" size={size} color={color} />
  ),
  transactions: (color, size = 24) => (
    <Ionicons name="clipboard" size={size} color={color} />
  ),
};

const CustomBottomTabs = ({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) => {
  // Animation values for each tab
  const animationValues = useRef(
    state.routes.map(() => new Animated.Value(0))
  ).current;

  useEffect(() => {
    // Animate the selected tab
    state.routes.forEach((_, index) => {
      Animated.spring(animationValues[index], {
        toValue: state.index === index ? 1 : 0,
        useNativeDriver: true,
        bounciness: 0,
      }).start();
    });
  }, [state.index]);

  return (
    <View
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: Platform.OS === "ios" ? 24 : 16,
        flexDirection: "row",
        height: 72,
        backgroundColor: "#00a86b",
        borderRadius: 24,
        ...Platform.select({
          ios: {
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
          },
          android: {
            elevation: 12,
            overflow: "hidden",
          },
        }),
        paddingHorizontal: 8,
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.tabBarLabel === "string"
            ? options.tabBarLabel
            : typeof options.title === "string"
            ? options.title
            : route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const IconComponent = isFocused
          ? FOCUSED_ICONS[route.name]
          : ICONS[route.name];
        const scale = animationValues[index].interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.1],
        });

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
            }}
            activeOpacity={0.7}
          >
            <Animated.View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isFocused ? "#ffff" : "transparent",
                borderRadius: 20,
                paddingVertical: 8,
                paddingHorizontal: 7,
                transform: [{ scale }],
              }}
            >
              {IconComponent &&
                IconComponent(isFocused ? "#00a86b" : "#fff", 22)}
              {isFocused && (
                <Text
                  style={{
                    color: "#00a86b",
                    fontSize: 12,
                    marginLeft: 6,
                    fontWeight: "600",
                    includeFontPadding: false,
                  }}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              )}
            </Animated.View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default CustomBottomTabs;
