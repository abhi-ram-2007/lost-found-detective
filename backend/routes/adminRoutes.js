
const express = require("express");

const {
    getAdminStats,
    getAllUsers,
    getAllItems,
    adminDeleteItem,
    adminDeleteUser,
    updateUserRole
} = require("../controllers/adminController");

const protect = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

const router = express.Router();

// Every admin endpoint requires authentication and admin privileges
router.use(protect, admin);

router.get("/stats", getAdminStats);
router.get("/users", getAllUsers);
router.get("/items", getAllItems);

router.delete("/items/:id", adminDeleteItem);
router.delete("/users/:id", adminDeleteUser);

router.patch("/users/:id/role", updateUserRole);

module.exports = router;
