
const express = require("express");

const {
    createLostItem,
    getLostItems,
    getMyLostItems,
    updateLostItem,
    deleteLostItem,
    markItemAsFound,
    findSimilarItems
} = require("../controllers/lostItemController");

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

// Create a lost item report
router.post("/", protect, upload.single("image"), createLostItem);

// Get all lost item reports
router.get("/", protect, getLostItems);

// Get logged-in user's reports
router.get("/my-items", protect, getMyLostItems);

// Find visually similar items using AI
router.post(
    "/find-similar",
    protect,
    upload.single("image"),
    findSimilarItems
);

// Update a lost item report
router.put("/:id", protect, upload.single("image"), updateLostItem);

// Delete a lost item report
router.delete("/:id", protect, deleteLostItem);

// Mark an item as found
router.patch("/:id/found", protect, markItemAsFound);

module.exports = router;
