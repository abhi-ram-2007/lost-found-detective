
const express = require("express");

const {
    sendMessage,
    getMyMessages
} = require("../controllers/messageController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, sendMessage);

router.get("/my-messages", protect, getMyMessages);

module.exports = router;
