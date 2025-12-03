// models/LeetCode.js
const mongoose = require("mongoose");

const leetCodeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], default: "Easy" },
    status: { type: String, enum: ["Planned", "In Progress", "Done"], default: "Planned" },
    date: { type: Date, default: Date.now },
    notes: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model("LeetCode", leetCodeSchema);
