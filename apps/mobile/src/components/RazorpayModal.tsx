import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  Text,
  View,
} from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { ShieldCheck, X } from "lucide-react-native";
import { useApp } from "../context/AppContext";

export type ActivePaymentOrder = {
  examId: string;
  examTitle: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  userName?: string;
  userEmail?: string;
};

type RazorpayModalProps = {
  order: ActivePaymentOrder | null;
  verifying: boolean;
  onSuccess: (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void;
  onClose: (reason?: string) => void;
};

function escapeHtml(val: string) {
  return val
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function RazorpayModal({ order, verifying, onSuccess, onClose }: RazorpayModalProps) {
  const { palette, isMarathi } = useApp();
  const [webLoading, setWebLoading] = useState(true);

  const html = useMemo(() => {
    if (!order) return "";
    const cfg = JSON.stringify({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency || "INR",
      name: "MahaExam",
      description: order.examTitle || "MahaExam Mock Test",
      order_id: order.orderId,
      prefill: {
        name: order.userName || "MahaExam Aspirant",
        email: order.userEmail || "",
      },
      theme: { color: "#1E3A8A" },
    });

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      background: #F8FAFC;
      color: #0F172A;
      display: flex;
      min-height: 100vh;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 24px;
      box-sizing: border-box;
    }
    .card {
      background: #fff;
      border-radius: 18px;
      padding: 24px;
      box-shadow: 0 8px 24px rgba(15,23,42,0.08);
      max-width: 340px;
      width: 100%;
    }
    .btn {
      margin-top: 16px;
      background: #1E3A8A;
      color: #fff;
      border: 0;
      border-radius: 12px;
      padding: 12px 18px;
      font-size: 15px;
      font-weight: 700;
      width: 100%;
    }
  </style>
</head>
<body>
  <div class="card">
    <h3 style="margin:0 0 8px">${escapeHtml(order.examTitle || "Exam Unlock")}</h3>
    <p style="margin:0;color:#475569;font-size:14px">Opening Razorpay Secure Checkout (₹${Math.round(order.amount / 100)})...</p>
    <button class="btn" onclick="openCheckout()">Pay ₹${Math.round(order.amount / 100)} Now</button>
  </div>
  <script>
    function postMsg(type, payload) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload || {} }));
      }
    }
    function openCheckout() {
      if (!window.Razorpay) {
        postMsg("error", { message: "Razorpay SDK unavailable" });
        return;
      }
      var options = ${cfg};
      options.handler = function(res) {
        postMsg("success", {
          razorpay_order_id: res.razorpay_order_id,
          razorpay_payment_id: res.razorpay_payment_id,
          razorpay_signature: res.razorpay_signature
        });
      };
      options.modal = {
        ondismiss: function() { postMsg("dismissed", {}); }
      };
      var rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function(res) {
        postMsg("failed", { message: (res && res.error && res.error.description) || "Payment failed" });
      });
      rzp.open();
    }
    window.addEventListener("load", function() {
      setTimeout(openCheckout, 200);
    });
  </script>
</body>
</html>`;
  }, [order]);

  if (!order) return null;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "success" && msg.payload?.razorpay_payment_id) {
        onSuccess(msg.payload);
      } else if (msg.type === "failed") {
        onClose(msg.payload?.message || "Payment failed");
      } else if (msg.type === "error") {
        onClose(msg.payload?.message || "Checkout unavailable");
      } else if (msg.type === "dismissed") {
        onClose();
      }
    } catch {}
  };

  return (
    <Modal visible={Boolean(order)} animationType="slide" onRequestClose={() => onClose()}>
      <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: palette.border,
            backgroundColor: palette.surface,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
            <ShieldCheck size={20} color={palette.success} />
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{ fontSize: 15, fontWeight: "800", color: palette.foreground }}
              >
                {isMarathi ? "सुरक्षित Razorpay पेमेंट" : "Razorpay Secure Checkout"}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 12, color: palette.mutedForeground }}>
                ₹{Math.round(order.amount / 100)} • {order.examTitle}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => onClose()}
            disabled={verifying}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: palette.muted,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={18} color={palette.foreground} />
          </Pressable>
        </View>

        {verifying ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
            <ActivityIndicator size="large" color={palette.primary} />
            <Text style={{ fontSize: 15, fontWeight: "700", color: palette.foreground }}>
              {isMarathi ? "पेमेंट तपासणी सुरू आहे..." : "Verifying payment & unlocking exam..."}
            </Text>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            {webLoading ? (
              <View
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: palette.background,
                }}
              >
                <ActivityIndicator size="large" color={palette.primary} />
              </View>
            ) : null}
            <WebView
              originWhitelist={["*"]}
              source={{ html, baseUrl: "https://mahaexam-final.vercel.app" }}
              javaScriptEnabled
              domStorageEnabled
              onLoadEnd={() => setWebLoading(false)}
              onMessage={handleMessage}
              onShouldStartLoadWithRequest={(req) => {
                const url = req.url || "";
                if (
                  url.startsWith("upi:") ||
                  url.startsWith("tez:") ||
                  url.startsWith("gpay:") ||
                  url.startsWith("phonepe:") ||
                  url.startsWith("paytmmp:") ||
                  url.startsWith("bhim:") ||
                  url.startsWith("intent:")
                ) {
                  void Linking.openURL(url).catch(() => {});
                  return false;
                }
                return true;
              }}
            />
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}
