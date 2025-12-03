// models/Task.js
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    date: { type: Date, required: true },
    type: { type: String, enum: ["LeetCode", "MainTrack", "Routine", "Other"], default: "Other" },
    status: { type: String, enum: ["Pending", "Done"], default: "Pending" },
    notes: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
