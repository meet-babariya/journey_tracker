// routes/leetcodeRoutes.js
const express = require("express");
const LeetCode = require("../models/LeetCode");

const router = express.Router();

// Create a LeetCode entry
router.post("/", async (req, res) => {
  try {
    const lc = await LeetCode.create(req.body);
    res.status(201).json(lc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all LeetCode entries
router.get("/", async (req, res) => {
  try {
    const list = await LeetCode.find().sort({ date: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update by id
router.put("/:id", async (req, res) => {
  try {
    const updated = await LeetCode.findByIdAndUpdate(req.params.id, req.body, {
      new: true
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete by id
router.delete("/:id", async (req, res) => {
  try {
    await LeetCode.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
