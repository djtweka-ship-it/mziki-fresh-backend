const express = require("express");
const admin = require("firebase-admin");
const crypto = require("crypto");

const app = express();

app.use(express.json({ limit: "20kb" }));

// Health Check
app.get("/api/health", (req, res) => {
res.status(200).json({
success: true,
status: "healthy",
service: "mziki-fresh-backend"
});
});

// Firebase Configuration
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!serviceAccountJson) {
throw new Error("Firebase service account is missing");
}

try {
admin.initializeApp({
credential: admin.credential.cert(
JSON.parse(serviceAccountJson)
)
});
} catch (error) {
console.error("Firebase initialization failed:", error.message);
process.exit(1);
}

// Admin Authentication
function authenticateAdmin(req, res, next) {
const authHeader = req.headers.authorization || "";

const token = authHeader.startsWith("Bearer ")
? authHeader.slice(7)
: "";

const adminToken = process.env.FCM_ADMIN_TOKEN || "";

if (
!token ||
!adminToken ||
token.length !== adminToken.length ||
!crypto.timingSafeEqual(
Buffer.from(token),
Buffer.from(adminToken)
)
) {
return res.status(401).json({
success: false,
message: "Unauthorized"
});
}

next();
}

// Root Endpoint
app.get("/", (req, res) => {
res.status(200).json({
success: true,
message: "Mziki Fresh Backend is running"
});
});

// Send FCM Notification
app.post(
"/api/fcm/test",
authenticateAdmin,
async (req, res) => {
try {
const topic = req.body.topic || "all_users";
const title = req.body.title || "Mziki Fresh";
const body = req.body.body || "New updates are available!";

  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(topic)) {
    return res.status(400).json({
      success: false,
      message: "Invalid topic"
    });
  }

  const message = {
    topic: topic,
    notification: {
      title: title,
      body: body
    },
    android: {
      priority: "high"
    }
  };

  const response = await admin.messaging().send(message);

  return res.status(200).json({
    success: true,
    message: "Notification sent successfully",
    messageId: response
  });

} catch (error) {
  console.error("FCM Error:", error);

  return res.status(500).json({
    success: false,
    message: "Failed to send notification"
  });
}

}
);

// Start Server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
console.log("Mziki Fresh Backend running on port ${PORT}");
});
