// models/Topic.js
const mongoose = require("mongoose");

const topicSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },          // e.g. "Graphs", "OS Scheduling", "Docker"
    category: { type: String },                      // e.g. "DSA", "Web", "ML", "DevOps"
    status: {                                        // how far you are with this topic
      type: String,
      enum: ["Planned", "Learning", "Completed"],
      default: "Planned"
    },
    targetDate: { type: Date },                      // optional deadline
    notes: { type: String }                          // anything you want to remember
  },
  { timestamps: true }                               // adds createdAt and updatedAt
);

module.exports = mongoose.model("Topic", topicSchema);
