// server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const { MONGODB_URI } = require("./config");

const leetcodeRoutes = require("./routes/leetcodeRoutes");
const topicRoutes = require("./routes/topicRoutes");
const taskRoutes = require("./routes/taskRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Static frontend
app.use(express.static(path.join(__dirname, "public")));

// API routes
app.use("/api/leetcode", leetcodeRoutes);
app.use("/api/topics", topicRoutes);
app.use("/api/tasks", taskRoutes);

// MongoDB connection
mongoose
  .connect(MONGODB_URI, { autoIndex: true })
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
