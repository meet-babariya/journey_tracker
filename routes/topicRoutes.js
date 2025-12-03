// routes/topicRoutes.js
const express = require("express");
const Topic = require("../models/Topic");

const router = express.Router();

// Create topic
router.post("/", async (req, res) => {
  try {
    const topic = await Topic.create(req.body);
    res.status(201).json(topic);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all topics
router.get("/", async (req, res) => {
  try {
    const list = await Topic.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update topic
router.put("/:id", async (req, res) => {
  try {
    const updated = await Topic.findByIdAndUpdate(req.params.id, req.body, {
      new: true
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete topic
router.delete("/:id", async (req, res) => {
  try {
    await Topic.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
